---
title: "Go 1.25 (2025-08-12)"
url: "https://goframe.org/en/release/golang/go1.25"
markdown_url: "https://goframe.org/en/release/golang/go1.25.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Release Notes"
category: "Release Notes / golang"
published: "2025-12-11"
updated: "2026-12-18"
description: "Go 1.25 was released in August 2025. This release brings numerous improvements to the toolchain, runtime, and standard library, while maintaining the Go 1 compatibility promise."
---

# Go 1.25 (2025-08-12)

Go 1.25 was released in August 2025. This release brings numerous improvements to the toolchain, runtime, and standard library, while maintaining the Go 1 compatibility promise.

## Language Changes

Go 1.25 introduces no language changes that affect Go programs. However, in the [language specification](https://go.dev/ref/spec), the notion of core types has been removed in favor of dedicated descriptive prose.

## Toolchain

### Go Command

- **ASan Memory Leak Detection**: The `go build -asan` option now does leak detection by default at program exit. This will report an error if memory allocated by C is not freed and is not referenced by any other memory allocated by either C or Go. These new error reports may be disabled by setting `ASAN_OPTIONS=detect_leaks=0` in the environment when running the program.

- **Optimized Tool Dependencies**: The Go distribution will include fewer prebuilt tool binaries. Core toolchain binaries such as the compiler and linker will still be included, but tools not invoked by build or test operations will be built and run by `go tool` as needed.

- **`ignore` Directive**: The new `go.mod` `ignore` directive can be used to specify directories the `go` command should ignore. Files in these directories and their subdirectories will be ignored by the `go` command when matching package patterns, such as `all` or `./...`, but will still be included in module zip files.

- **Enhanced `go doc`**: The new `go doc -http` option will start a documentation server showing documentation for the requested object, and open the documentation in a browser window.

- **Improved `go version`**: The new `go version -m -json` option will print the JSON encodings of the `runtime/debug.BuildInfo` structs embedded in the given Go binary files.

- **Module Subdirectory Support**: The `go` command now supports using a repository subdirectory as the path for a module root, using the `<meta name="go-import" content="root-path vcs repo-url subdir">` syntax to indicate that `root-path` corresponds to `subdir` of `repo-url`.

- **`work` Package Pattern**: The new `work` package pattern matches all packages in the work (formerly called main) modules: either the single work module in module mode or the set of workspace modules in workspace mode.

- **Toolchain Line Removal**: When the `go` command updates the `go` line in a `go.mod` or `go.work` file, it no longer adds a toolchain line specifying the command's current version.

### Vet Tool

- New analyzers:
  - **`waitgroup`**: Reports misplaced calls to `sync.WaitGroup.Add`.
  - **`hostport`**: Reports uses of `fmt.Sprintf("%s:%d", host, port)` to construct addresses for `net.Dial`, as these will not work with IPv6; instead it suggests using `net.JoinHostPort`.

## Runtime

### Container-Aware GOMAXPROCS

The default behavior of `GOMAXPROCS` has changed in Go 1.25:

- **Linux cgroup Awareness**: On Linux, the runtime considers the CPU bandwidth limit of the cgroup containing the process, if any. If the CPU bandwidth limit is lower than the number of logical CPUs available, `GOMAXPROCS` will default to the lower limit. In container runtime systems like Kubernetes, cgroup CPU bandwidth limits generally correspond to the "CPU limit" option.

- **Dynamic Updates**: On all OSes, the runtime periodically updates `GOMAXPROCS` if the number of logical CPUs available or the cgroup CPU bandwidth limit are changed. To support reading updated cgroup limits, the runtime will keep cached file descriptors for cgroup files for the lifetime of the process.

- **Disable Mechanism**: Both of these behaviors are automatically disabled if `GOMAXPROCS` is set manually via the `GOMAXPROCS` environment variable or a call to `runtime.GOMAXPROCS`. They can also be disabled explicitly with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.

### New Experimental Garbage Collector

- A new garbage collector is now available as an experiment. This collector's design improves the performance of marking and scanning small objects through better locality and CPU scalability. Benchmark result vary, but we expect somewhere between a 10–40% reduction in garbage collection overhead in real-world programs that heavily use the garbage collector.

- The new garbage collector may be enabled by setting `GOEXPERIMENT=greenteagc` at build time. We expect the design to continue to evolve and improve. To that end, we encourage Go developers to try it out and report back their experiences. See the [GitHub issue](https://go.dev/issue/73581) for more details.

### Trace Flight Recorder

- The new [runtime/trace.FlightRecorder](https://go.dev/pkg/runtime/trace#FlightRecorder) API provides a lightweight way to capture a runtime execution trace by continuously recording the trace into an in-memory ring buffer. When a significant event occurs, a program can call `FlightRecorder.WriteTo` to snapshot the last few seconds of the trace to a file. This approach produces a much smaller trace by enabling applications to capture only the traces that matter.

- The length of time and amount of data captured by a [FlightRecorder](https://go.dev/pkg/runtime/trace#FlightRecorder) may be configured within the [FlightRecorderConfig](https://go.dev/pkg/runtime/trace#FlightRecorderConfig).

### Unhandled Panic Output Change

- The message printed when a program exits due to an unhandled panic that was recovered and repanicked no longer repeats the text of the panic value.

Previously:
```
panic: PANIC [recovered]
  panic: PANIC
```

Now:
```
panic: PANIC [recovered, repanicked]
```

### Linux VMA Names

- On Linux systems with kernel support for anonymous VMA (virtual memory area) names (`CONFIG_ANON_VMA_NAME`), the Go runtime will annotate anonymous memory mappings with context about their purpose, e.g., `[anon: Go: heap]` for heap memory. This can be disabled with the GODEBUG setting `decoratemappings=0`.

## Compiler

### nil Pointer Bug Fix

- This release fixes a compiler bug from Go 1.21 that could incorrectly delay nil pointer checks. Programs like the following, which used to execute successfully (incorrectly, in violation of the Go spec), will now panic:

```go
package main

import "os"

func main() {
    f, err := os.Open("nonExistentFile")
    name := f.Name()  // If err is non-nil, f is nil and this should panic
    if err != nil {
        return
    }
    println(name)
}
```

If this change is affecting your code, the solution is to put the non-nil error check earlier in your code, preferably immediately after the error-generating statement.

### DWARF 5 Support

- The compiler and linker in Go 1.25 now generate debug information using [DWARF version 5](https://dwarfstd.org/dwarf5std.html); the newer DWARF representation reduces the space required for debugging information in Go binaries, and reduces the time for linking, especially for large Go binaries. DWARF 5 generation is disabled if the `GOEXPERIMENT=nodwarf5` environment variable is set at build time (this fallback may be removed in a future Go release).

### Faster Slices

- The compiler can now allocate the backing store for slices on the stack in more situations, which improves performance. This change has the potential to amplify the effects of incorrect `unsafe.Pointer` usage (see [issue 73199](https://go.dev/issue/73199)). Problematic allocations can be found using the [bisect tool](https://pkg.go.dev/golang.org/x/tools/cmd/bisect) using the `-compile=variablemake` flag. All new stack allocations can also be turned off using `-gcflags=all=-d=variablemakehash=n`.

## Linker

The linker now accepts a `-funcalign=N` command line option that specifies the alignment of function entries. The default value is platform-dependent, and is unchanged in this release.

## Standard Library

### New testing/synctest Package

- The new [testing/synctest](https://go.dev/pkg/testing/synctest) package provides support for testing concurrent code.

- The [Test](https://go.dev/pkg/testing/synctest#Test) function runs a test function in an isolated "bubble". Within the bubble, time is virtualized: `time` package functions operate on a fake clock and the clock moves forward instantaneously if all goroutines in the bubble are durably blocked.

- The [Wait](https://go.dev/pkg/testing/synctest#Wait) function waits for all goroutines in the current bubble to block.

This package was first made available in Go 1.24 under `GOEXPERIMENT=synctest`, with a slightly different API. The experiment has now graduated to general availability. The old API is still present if `GOEXPERIMENT=synctest` is set, but will be removed in Go 1.26.

### New Experimental encoding/json/v2 Package

- Go 1.25 includes a new, experimental JSON implementation, which can be enabled by setting the environment variable `GOEXPERIMENT=jsonv2` at build time.

When enabled, two new packages are available:

- The [encoding/json/v2](https://go.dev/pkg/encoding/json/v2) package is a major revision of the `encoding/json` package.
- The [encoding/json/jsontext](https://go.dev/pkg/encoding/json/jsontext) package provides lower-level processing of JSON syntax.

In addition, when the `"jsonv2"` `GOEXPERIMENT` is enabled:

- The [encoding/json](https://go.dev/pkg/encoding/json) package uses the new JSON implementation. Marshaling and unmarshaling behavior is unaffected, but the text of errors returned by package functions may change.
- The [encoding/json](https://go.dev/pkg/encoding/json) package contains a number of new options which may be used to configure the marshaler and unmarshaler.

The new implementation performs substantially better than the existing one under many scenarios. In general, encoding performance is at parity between the implementations and decoding is substantially faster in the new one. See [github.com/go-json-experiment/jsonbench](https://github.com/go-json-experiment/jsonbench) for more details.

Users of `encoding/json` are encouraged to test their programs with `GOEXPERIMENT=jsonv2` enabled to help detect any compatibility issues with the new implementation.

### Other Standard Library Improvements

**Archiving and Encoding**:

- **archive/tar**: The `Writer.AddFS` implementation now supports symbolic links for filesystems that implement `io/fs.ReadLinkFS`.

- **encoding/asn1**: `Unmarshal` and `UnmarshalWithParams` now parse the ASN.1 types `T61String` and `BMPString` more consistently. This may result in some malformed encodings that were previously accepted now being rejected.

**Cryptography and Security**:

- **crypto**: Added the `MessageSigner` signing interface and `SignMessage` function to support signers that hash the message to be signed themselves. Modifying the `fips140` GODEBUG setting after initialization is now a no-op. SHA-1, SHA-256, and SHA-512 are now slower on amd64 without AVX2 instructions.

- **crypto/ecdsa**: Added low-level encoding functions `ParseRawPrivateKey`, `ParseUncompressedPublicKey`, `PrivateKey.Bytes`, and `PublicKey.Bytes`. Signing in FIPS 140-3 mode is now 4x faster.

- **crypto/ed25519**: Signing in FIPS 140-3 mode is now 4x faster.

- **crypto/elliptic**: The hidden and undocumented `Inverse` and `CombinedMult` methods have been removed.

- **crypto/rsa**: `PublicKey` no longer claims that the modulus value is treated as secret. RSA key generation is now 3x faster.

- **crypto/sha1**: Hashing is now 2x faster on amd64 when SHA-NI instructions are available.

- **crypto/sha3**: Hashing is now 2x faster on Apple M processors. Added the `SHA3.Clone` method.

- **crypto/tls**: Added the `ConnectionState.CurveID` field exposing the key exchange mechanism, and the `Config.GetEncryptedClientHelloKeys` callback. SHA-1 signature algorithms are now disallowed in TLS 1.2 handshakes (RFC 9155), and can be re-enabled via the `tlssha1=1` GODEBUG setting. In FIPS 140-3 mode, TLS 1.2 now requires Extended Master Secret, and Ed25519 and X25519MLKEM768 are now allowed. TLS servers now prefer the highest supported protocol version. TLS clients and servers are now stricter in following the specifications and reject non-compliant behavior.

- **crypto/x509**: `CreateCertificate`, `CreateCertificateRequest`, and `CreateRevocationList` now support the `crypto.MessageSigner` signing interface. `CreateCertificate` now populates a missing `SubjectKeyId` using truncated SHA-256 (can fall back to SHA-1 via the `x509sha256skid=0` GODEBUG setting). `ParseCertificate` now rejects certificates containing a `BasicConstraints` extension with a negative `pathLenConstraint`, and handles ASN.1 `T61String` and `BMPString` types more consistently.

**Debugging and Analysis**:

- **debug/elf**: Added the `PT_RISCV_ATTRIBUTES` and `SHT_RISCV_ATTRIBUTES` constants for RISC-V ELF parsing.

**Code Analysis and Compilation**:

- **go/ast**: The `FilterPackage`, `PackageExports`, and `MergePackageFiles` functions are deprecated. Added the `PreorderStack` function, which provides AST traversal along with the stack of enclosing nodes.

- **go/parser**: The `ParseDir` function is deprecated.

- **go/token**: Added the `FileSet.AddExistingFiles` method to add existing `File`s to a `FileSet`, or construct a `FileSet` for an arbitrary set of `File`s.

- **go/types**: `Var` now has a `Kind` method that classifies the variable (package-level, receiver, parameter, result, local variable, or struct field). Added the `LookupSelection` function, similar to `LookupFieldOrMethod` but returning the result as a `Selection`.

**Hashing and Logging**:

- **hash**: Added the `XOF` interface for extendable-output functions (such as SHAKE). All standard library `Hash` implementations now implement the `Cloner` interface, allowing callers to obtain a copy of the `Hash` state.

- **hash/maphash**: Added the `Hash.Clone` method implementing the `hash.Cloner` interface.

- **log/slog**: Added the `GroupAttrs` function to create a group `Attr` from a slice of `Attr` values. `Record` now has a `Source` method returning the source location or `nil`.

**MIME and Networking**:

- **mime/multipart**: Added the `FileContentDisposition` helper function to build multipart `Content-Disposition` header fields.

- **net**: `LookupMX` and `Resolver.LookupMX` now return DNS names that look like valid IP addresses as well as valid domain names (previously IP addresses were discarded per the spec, though some name servers return them in practice). On Windows, `ListenMulticastUDP` now supports IPv6 addresses. On Windows, `FileConn`, `FilePacketConn`, and `FileListener` are now implemented for converting between `os.File` and network connections, along with the `File` methods on `TCPConn`, `UDPConn`, `UnixConn`, `IPConn`, `TCPListener`, and `UnixListener`.

- **net/http**: Added `CrossOriginProtection` to implement CSRF protection using modern browser Fetch metadata without requiring tokens or cookies, supporting origin-based and pattern-based bypasses.

**Operating System and Filesystem**:

- **io/fs**: Added the `ReadLinkFS` interface providing the ability to read symbolic links.

- **os**: On Windows, `NewFile` now supports handles opened for asynchronous I/O (`FILE_FLAG_OVERLAPPED`), associating them with the runtime's I/O completion port. `DirFS` and `Root.FS` implement the `io/fs.ReadLinkFS` interface. `CopyFS` supports copying symbolic links when copying a filesystem that implements `io/fs.ReadLinkFS`. `Root` adds several methods: `Chmod`, `Chown`, `Chtimes`, `Lchown`, `Link`, `MkdirAll`, `ReadFile`, `Readlink`, `RemoveAll`, `Rename`, `Symlink`, and `WriteFile`.

**Reflection and Patterns**:

- **reflect**: Added the `TypeAssert` function to convert a `Value` directly to a Go value of the given type, avoiding unnecessary memory allocations.

- **regexp/syntax**: `\p{name}` and `\P{name}` now accept additional names (`Any`, `ASCII`, `Assigned`, `Cn`, `LC`) and Unicode category aliases (such as `\p{Letter}` for `\pL`). Following Unicode TR18, name lookups are now case-insensitive.

**Runtime and Testing**:

- **runtime**: Cleanup functions scheduled by `AddCleanup` are now executed concurrently and in parallel. Added the `SetDefaultGOMAXPROCS` function to reset `GOMAXPROCS` to the runtime default. Added the `checkfinalizers=1` GODEBUG setting to help diagnose issues with finalizers and cleanups.

- **runtime/pprof**: Mutex contention profiles now properly point to the end of the critical section that caused the delay. The `runtimecontentionstacks` GODEBUG setting has been removed.

- **sync**: Added the `WaitGroup.Go` method to simplify goroutine creation and counting.

- **testing**: Added `T.Attr`, `B.Attr`, and `F.Attr` methods to emit attributes to the test log (appearing as `"attr"` actions in `-json` flag output). Added the `Output` method providing an `io.Writer` that writes to the test output stream (like `TB.Log`, but omitting file and line numbers). `AllocsPerRun` now panics if parallel tests are running (to help catch bugs caused by concurrent allocations).

- **testing/fstest**: `MapFS` implements the `io/fs.ReadLinkFS` interface. `TestFS` verifies the functionality of the `io/fs.ReadLinkFS` interface if implemented, and no longer follows symbolic links to avoid infinite recursion.

**Unicode and Value Interning**:

- **unicode**: Added the `CategoryAliases` map providing access to category aliases (such as `"Letter"` for `"L"`). Added the `Cn` (unassigned code points) and `LC` (cased letters) categories (which were defined by Unicode but inadvertently omitted in earlier Go versions). The `C` category now includes `Cn`, covering all unassigned code points.

- **unique**: Reclaims interned values more eagerly, efficiently, and in parallel, preventing memory blowups when interning large numbers of unique values. Values passed to `Make` containing chains of `Handle`s are now collected promptly in a single garbage collection cycle rather than requiring multiple cycles.

## Platform Support

### Darwin (macOS)

- Go 1.25 requires macOS 12 Monterey or later. Support for previous versions has been discontinued.

### Windows

- Go 1.25 is the last release that contains the broken 32-bit `windows/arm` port. It will be removed in Go 1.26.

### AMD64

- In `GOAMD64=v3` mode or higher, the compiler now uses fused multiply-add instructions to make floating-point arithmetic faster and more accurate. This may change the exact floating-point values produced by a program. To avoid fusion, use an explicit `float64` conversion such as `float64(a*b)+c`.

### Loong64

- The `linux/loong64` port now supports the race detector, collecting tracebacks from C code via `runtime.SetCgoTraceback`, and linking cgo programs with internal linking mode.

### RISC-V

- The `linux/riscv64` port now supports the `plugin` build mode.
- The `GORISCV64` environment variable now accepts a new value, `rva23u64`, which selects the RVA23U64 user-mode application profile.

## Compatibility Notes

Go 1.25 continues to follow the [Go 1 compatibility promise](https://go.dev/doc/go1compat). Almost all Go programs should continue to compile and run as expected.

### Deprecations

The following are deprecated and planned for removal in future releases:

- **go/ast**: The `FilterPackage`, `PackageExports`, `MergePackageFiles` functions and `MergeMode` type, used only with the deprecated `Object` and `Package` machinery.
- **go/parser**: The `ParseDir` function is deprecated.
- **testing/synctest**: The old API is still present if `GOEXPERIMENT=synctest` is set, but will be removed in Go 1.26.

## References

For more details, please refer to the official release notes: [Go 1.25 Release Notes](https://go.dev/doc/go1.25)
