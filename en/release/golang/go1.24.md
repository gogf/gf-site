---
title: "Go 1.24 (2025-02-11)"
url: "https://goframe.org/en/release/golang/go1.24"
markdown_url: "https://goframe.org/en/release/golang/go1.24.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Release Notes"
category: "Release Notes / golang"
published: "2025-12-09"
updated: "2026-12-18"
description: "Go 1.24 was released in February 2025, six months after Go 1.23. Most changes are in the implementation of the toolchain, runtime, and libraries. Go 1.24 continues to uphold the Go 1 compatibility promise. We expect almost all Go programs to continue to compile and run as before."
---

# Go 1.24 (2025-02-11)

Go 1.24 was released in February 2025, six months after [Go 1.23](https://go.dev/doc/go1.23). Most changes are in the implementation of the toolchain, runtime, and libraries. Go 1.24 continues to uphold the [Go 1 compatibility promise](https://go.dev/doc/go1compat). We expect almost all Go programs to continue to compile and run as before.

## Language Changes

Go 1.24 now fully supports [generic type aliases](https://go.dev/issue/46477). Type aliases may be parameterized just like defined types. See the [language specification](https://go.dev/ref/spec#Alias_declarations) for details. This feature can currently be disabled by setting `GOEXPERIMENT=noaliastypeparams`, but this setting will be removed in Go 1.25.

## Toolchain

### Go Command

- **Tool Dependency Management**: Go modules can now track executable dependencies using `tool` directives in `go.mod` and run those tools with the `go tool` command. This eliminates the previous workaround of using "tools.go" files. See the [documentation](https://go.dev/doc/modules/managing-dependencies#tools) for more information.
  - Added the `-tool` flag to `go get` to add a `tool` directive to the current module.
  - Added the `tool` meta-pattern to refer to all tools in the current module. You can use `go get tool` to upgrade all tools or `go install tool` to install them to the `GOBIN` directory.

- **Cache Improvements**: Executables created by `go run` and the new `go tool` behavior are now cached in the Go build cache, making repeated executions faster. See [#69290](https://go.dev/issue/69290).

- **JSON Output**:
  - The `go build` and `go install` commands now accept the `-json` flag to report build output and failures in structured JSON format. See `go help buildjson` for details on the reporting format.
  - `go test -json` now reports build output and failures in JSON format, interleaved with test result JSON. These are distinguished by new `Action` types. To restore text build output, set the [GODEBUG](https://go.dev/doc/godebug) setting `gotestjsonbuildtext=1`.

- **Private Module Authentication**: Added the `GOAUTH` environment variable, providing a flexible way to authenticate private module fetches. See `go help goauth` for more information.

- **Version Information**: The `go build` command now sets the main module's version in the compiled binary based on the version control system tag and/or commit. A `+dirty` suffix is appended if there are uncommitted changes. Use the `-buildvcs=false` flag to omit version control information.

- **Toolchain Tracing**: Added the [GODEBUG](https://go.dev/doc/godebug) setting [toolchaintrace=1](https://go.dev/doc/toolchain#select) to trace the `go` command's toolchain selection process.

### Cgo

Cgo supports new annotations to improve runtime performance:

- `#cgo noescape cFunctionName`: Tells the compiler that memory passed to the C function does not escape.
- `#cgo nocallback cFunctionName`: Tells the compiler that the C function does not call back into any Go functions.

See the [cgo documentation](https://go.dev/pkg/cmd/cgo#hdr-Optimizing_calls_of_C_code) for more information.

Cgo now better detects multiple incompatible declarations of C functions across different files. For example, if `f` is declared as both `void f(int)` and `void f(double)`, cgo reports an error instead of potentially generating an incorrect call sequence for `f(0)`. See [#67699](https://go.dev/issue/67699).

### Objdump

The [objdump](https://go.dev/cmd/objdump) tool now supports disassembly on 64-bit LoongArch (`GOARCH=loong64`), RISC-V (`GOARCH=riscv64`), and S390X (`GOARCH=s390x`) architectures.

### Vet

- **New `tests` Analyzer**: Reports common mistakes in tests, fuzz tests, benchmarks, and examples, such as malformed names, incorrect signatures, or examples that document non-existent identifiers. Some of these mistakes may cause tests not to run. This analyzer is among the subset of analyzers run by `go test`.

- **`printf` Analyzer Improvements**: Now reports calls of the form `fmt.Printf(s)`, where `s` is a non-constant format string with no other arguments. Such calls are almost always mistakes because the value of `s` may contain `%` signs; `fmt.Print` should be used instead. See [#60529](https://go.dev/issue/60529). Because this check produces many findings in existing code, it is only applied when the language version (specified by the `go` directive in `go.mod` or `//go:build` comments) is at least Go 1.24, avoiding continuous integration failures when updating to the 1.24 toolchain.

- **`buildtag` Analyzer Improvements**: Reports diagnostics when an invalid Go [major version build constraint](https://go.dev/pkg/cmd/go#hdr-Build_constraints) appears in a `//go:build` directive. For example, `//go:build go1.23.1` refers to a point release; `//go:build go1.23` should be used instead. See [#64127](https://go.dev/issue/64127).

- **`copylock` Analyzer Improvements**: Reports diagnostics when a variable declared in a 3-clause "for" loop (such as `for i := iter(); done(i); i = next(i) { ... }`) contains a `sync.Locker` (such as `sync.Mutex`). [Go 1.22](https://go.dev/doc/go1.22#language) changed the behavior of these loops to create a new variable for each iteration, copying the value from the previous iteration; this copy operation is unsafe for locks. See [#66387](https://go.dev/issue/66387).

### GOCACHEPROG

The `cmd/go` internal binary and test caching mechanism can now be implemented by child processes implementing a JSON protocol between the `cmd/go` tool and the child process named by the `GOCACHEPROG` environment variable. This was previously behind a `GOEXPERIMENT`. See the [documentation](https://go.dev/cmd/go/internal/cacheprog) for protocol details.

## Runtime

Several performance improvements to the runtime have decreased CPU overheads by 2–3% on average across a suite of representative benchmarks, depending on the application. These improvements include:

- **New Map Implementation**: A new built-in `map` implementation based on [Swiss Tables](https://abseil.io/about/design/swisstables).
- **Efficient Memory Allocation**: More efficient small object memory allocation.
- **New Mutex Implementation**: A new runtime-internal mutex implementation.

The new map implementation and new mutex implementation can be disabled by setting `GOEXPERIMENT=noswissmap` and `GOEXPERIMENT=nospinbitmutex` at build time, respectively.

## Compiler

The compiler already disallowed defining new methods with receiver types that were generated by cgo, but it was possible to circumvent that restriction via an alias type. Go 1.24 now always reports an error if a receiver denotes a cgo-generated type, whether directly or indirectly (through an alias type).

## Linker

The linker now generates a GNU build ID (the ELF `NT_GNU_BUILD_ID` note) on ELF platforms and a UUID (the Mach-O `LC_UUID` load command) on macOS by default. The build ID or UUID is derived from the Go build ID. It can be disabled with the `-B none` linker flag, or overridden with a user-specified hexadecimal value using the `-B 0xNNNN` linker flag.

## Bootstrap

Go 1.24 now requires Go 1.22.6 or later for bootstrap. We expect that Go 1.26 will require a point release of Go 1.24 or later for bootstrap.

## Standard Library

### Directory-Limited Filesystem Access

Added the [os.Root](https://go.dev/pkg/os#Root) type, providing the ability to perform filesystem operations within a specific directory.

The [os.OpenRoot](https://go.dev/pkg/os#OpenRoot) function opens a directory and returns an [os.Root](https://go.dev/pkg/os#Root). Methods on [os.Root](https://go.dev/pkg/os#Root) operate within the directory and do not permit paths that refer to locations outside the directory, including ones that follow symbolic links out of the directory. The methods on `os.Root` mirror most of the filesystem operations available in the `os` package, including for example [os.Root.Open](https://go.dev/pkg/os#Root.Open), [os.Root.Create](https://go.dev/pkg/os#Root.Create), [os.Root.Mkdir](https://go.dev/pkg/os#Root.Mkdir), and [os.Root.Stat](https://go.dev/pkg/os#Root.Stat).

### New Benchmark Function

Benchmarks may now use the faster and less error-prone [testing.B.Loop](https://go.dev/pkg/testing#B.Loop) method to perform benchmark iterations in the form `for b.Loop() { ... }` in place of typical loop structures involving `b.N` such as `for range b.N`. This offers two significant advantages:

- The benchmark function will execute exactly once per `-count`, so expensive setup and cleanup steps execute only once.
- Function call parameters and results are kept alive, preventing the compiler from fully optimizing away the loop body.

### Improved Finalizers

The new [runtime.AddCleanup](https://go.dev/pkg/runtime#AddCleanup) function is a finalization mechanism that is more flexible, more efficient, and less error-prone than [runtime.SetFinalizer](https://go.dev/pkg/runtime#SetFinalizer). `AddCleanup` attaches a cleanup function to an object that will run once the object is no longer reachable. However, unlike `SetFinalizer`, multiple cleanups may be attached to a single object, cleanups may be attached to interior pointers, cleanups do not generally cause leaks when objects form a cycle, and cleanups do not delay the freeing of an object or objects it points to. New code should prefer `AddCleanup` over `SetFinalizer`.

### New weak Package

The new [weak](https://go.dev/pkg/weak/) package provides weak pointers.

Weak pointers are a low-level primitive provided to enable the creation of memory-efficient structures, such as weak maps for associating values, canonicalization maps for anything not covered by package [unique](https://go.dev/pkg/unique/), and various kinds of caches. To support these use cases, this release also provides [runtime.AddCleanup](https://go.dev/pkg/runtime/#AddCleanup) and [maphash.Comparable](https://go.dev/pkg/maphash/#Comparable).

### New Crypto Packages

#### crypto/mlkem

The new [crypto/mlkem](https://go.dev/pkg/crypto/mlkem/) package implements ML-KEM-768 and ML-KEM-1024.

ML-KEM is a post-quantum key exchange mechanism formerly known as Kyber and specified in [FIPS 203](https://doi.org/10.6028/NIST.FIPS.203).

#### crypto/hkdf, crypto/pbkdf2, and crypto/sha3

- **crypto/hkdf**: The new [crypto/hkdf](https://go.dev/pkg/crypto/hkdf/) package implements the HMAC-based Extract-and-Expand Key Derivation Function (HKDF), as defined in [RFC 5869](https://www.rfc-editor.org/rfc/rfc5869.html).

- **crypto/pbkdf2**: The new [crypto/pbkdf2](https://go.dev/pkg/crypto/pbkdf2/) package implements the password-based key derivation function (PBKDF2), as defined in [RFC 8018](https://www.rfc-editor.org/rfc/rfc8018.html).

- **crypto/sha3**: The new [crypto/sha3](https://go.dev/pkg/crypto/sha3/) package implements the SHA-3 hash functions and SHAKE and cSHAKE extendable-output functions, as defined in [FIPS 202](http://doi.org/10.6028/NIST.FIPS.202).

All three packages are based on pre-existing `golang.org/x/crypto/...` packages.

### FIPS 140-3 Compliance

This release includes [a new set of mechanisms to facilitate FIPS 140-3 compliance](https://go.dev/doc/security/fips140).

The **Go Cryptographic Module** is a set of internal standard library packages that are transparently used to implement FIPS 140-3 approved algorithms. Applications require no changes to use the Go Cryptographic Module for approved algorithms.

- **GOFIPS140**: New environment variable used to select the Go Cryptographic Module version to use in a build.
- **fips140 GODEBUG**: New [GODEBUG](https://go.dev/doc/godebug) setting used to enable FIPS 140-3 mode at runtime.

Go 1.24 includes the Go Cryptographic Module version v1.0.0, which is currently under test with a CMVP-accredited laboratory.

### New Experimental testing/synctest Package

The new experimental [testing/synctest](https://go.dev/pkg/testing/synctest/) package provides support for testing concurrent code.

- **[synctest.Run](https://go.dev/pkg/testing/synctest/#Run)**: Starts a group of goroutines in an isolated "bubble". Within the bubble, [time](https://go.dev/pkg/time) package functions operate on a fake clock.
- **[synctest.Wait](https://go.dev/pkg/testing/synctest#Wait)**: Waits for all goroutines in the current bubble to block.

The `synctest` package is experimental and must be enabled by setting `GOEXPERIMENT=synctest` at build time. The package API is subject to change in future releases. See [issue #67434](https://go.dev/issue/67434) for more information and to provide feedback.

### Other Significant Standard Library Changes

#### encoding/json

When marshaling, a struct field with the new `omitzero` option in the struct field tag will be omitted if its value is zero. If the field type has an `IsZero() bool` method, that will be used to determine whether the value is zero. Otherwise, the value is zero if it is [the zero value for its type](https://go.dev/ref/spec#The_zero_value). The `omitzero` field tag is clearer and less error-prone than `omitempty` when the intent is to omit zero values. In particular, unlike `omitempty`, `omitzero` omits zero-valued [time.Time](https://go.dev/pkg/time#Time) values, which is a common source of friction.

If both `omitempty` and `omitzero` are specified, the field will be omitted if the value is either empty or zero (or both).

[UnmarshalTypeError.Field](https://go.dev/pkg/encoding/json#UnmarshalTypeError.Field) now includes embedded structs to provide more detailed error messages.

#### bytes and strings

The [bytes](https://go.dev/pkg/bytes) and [strings](https://go.dev/pkg/strings) packages add several functions that work with iterators:

- **Lines**: Returns an iterator over the newline-terminated lines in the byte slice/string.
- **SplitSeq**: Returns an iterator over all subslices/substrings of the byte slice/string split around a separator.
- **SplitAfterSeq**: Returns an iterator over subslices/substrings of the byte slice/string split after each instance of a separator.
- **FieldsSeq** and **FieldsFuncSeq**: Return an iterator over subslices/substrings of the byte slice/string split around runs of whitespace characters or Unicode code points satisfying a predicate.

#### crypto/aes

The value returned by [NewCipher](https://go.dev/pkg/crypto/aes#NewCipher) no longer implements the `NewCTR`, `NewGCM`, `NewCBCEncrypter`, and `NewCBCDecrypter` methods. These methods were undocumented and were not available on all architectures. Instead, the [Block](https://go.dev/pkg/crypto/cipher#Block) value should be passed directly to the relevant [crypto/cipher](https://go.dev/pkg/crypto/cipher/) functions. For now, `crypto/cipher` still checks for those methods on `Block` values, even though they are no longer used by the standard library.

#### crypto/cipher

- **[NewGCMWithRandomNonce](https://go.dev/pkg/crypto/cipher#NewGCMWithRandomNonce)**: New function that returns an [AEAD](https://go.dev/pkg/crypto/cipher#AEAD) implementing AES-GCM by generating a random nonce during `Seal` and prepending it to the ciphertext.

- **[NewCTR](https://go.dev/pkg/crypto/cipher#NewCTR)**: The [Stream](https://go.dev/pkg/crypto/cipher#Stream) implementation returned when used with [crypto/aes](https://go.dev/pkg/crypto/aes/) is now several times faster on amd64 and arm64.

- **Deprecations**: [NewOFB](https://go.dev/pkg/crypto/cipher#NewOFB), [NewCFBEncrypter](https://go.dev/pkg/crypto/cipher#NewCFBEncrypter), and [NewCFBDecrypter](https://go.dev/pkg/crypto/cipher#NewCFBDecrypter) are now deprecated. OFB and CFB modes are not authenticated, which generally enables active attacks to manipulate and recover the plaintext. It is recommended that applications use [AEAD](https://go.dev/pkg/crypto/cipher#AEAD) modes instead. If an unauthenticated [Stream](https://go.dev/pkg/crypto/cipher#Stream) mode is required, use [NewCTR](https://go.dev/pkg/crypto/cipher#NewCTR) instead.

#### crypto/ecdsa

[PrivateKey.Sign](https://go.dev/pkg/crypto/ecdsa#PrivateKey.Sign) now produces a deterministic signature according to [RFC 6979](https://www.rfc-editor.org/rfc/rfc6979.html) if the random source is `nil`.

#### crypto/rand

- **[Read](https://go.dev/pkg/crypto/rand#Read)**: The function is now guaranteed not to fail. It will always return `nil` as the `error` result. If `Read` encounters an error while reading from [Reader](https://go.dev/pkg/crypto/rand#Reader), the program will irrecoverably crash. Note that the platform APIs used by the default `Reader` are all documented to always succeed, so this change should only affect programs that override the `Reader` variable. One exception is Linux kernels before 3.17, where the default `Reader` still opens `/dev/urandom` and may fail.

- **Linux 6.11+ Optimization**: On Linux 6.11 and later, `Reader` now uses the `getrandom` system call via vDSO. This is several times faster, especially for small reads.

- **OpenBSD Optimization**: On OpenBSD, `Reader` now uses `arc4random_buf(3)`.

- **[Text](https://go.dev/pkg/crypto/rand#Text)**: New function that can be used to generate cryptographically secure random text strings.

#### crypto/rsa

- **Key Size Restriction**: [GenerateKey](https://go.dev/pkg/crypto/rsa#GenerateKey) now returns an error if a key of less than 1024 bits is requested. All `Sign`, `Verify`, `Encrypt`, and `Decrypt` methods now return an error if used with a key smaller than 1024 bits. Such keys are insecure and should not be used. The [GODEBUG setting](https://go.dev/doc/godebug) `rsa1024min=0` restores the old behavior, but we recommend doing so only if necessary and only in tests, for example by adding a `//go:debug rsa1024min=0` line to a test file. A new `GenerateKey` [example](https://go.dev/pkg/crypto/rsa#example-GenerateKey-TestKey) provides an easy-to-use standard 2048-bit test key.

- **Precompute Improvements**: It is now safe and more efficient to call [PrivateKey.Precompute](https://go.dev/pkg/crypto/rsa#PrivateKey.Precompute) before [PrivateKey.Validate](https://go.dev/pkg/crypto/rsa#PrivateKey.Validate). `Precompute` is now faster in the presence of partially filled [PrecomputedValues](https://go.dev/pkg/crypto/rsa#PrecomputedValues), such as when unmarshaling from JSON.

- **Enhanced Key Validation**: The package now rejects more invalid keys even if `Validate` is not called, and [GenerateKey](https://go.dev/pkg/crypto/rsa#GenerateKey) may return new errors for broken random sources. The [Primes](https://go.dev/pkg/crypto/rsa#PrivateKey.Primes) and [Precomputed](https://go.dev/pkg/crypto/rsa#PrivateKey.Precomputed) fields of [PrivateKey](https://go.dev/pkg/crypto/rsa#PrivateKey) are now used and validated even when some values are missing. See also the changes to `crypto/x509` parsing and marshaling of RSA keys described below.

- **Expanded Signature Algorithms**: [SignPKCS1v15](https://go.dev/pkg/crypto/rsa#SignPKCS1v15) and [VerifyPKCS1v15](https://go.dev/pkg/crypto/rsa#VerifyPKCS1v15) now support SHA-512/224, SHA-512/256, and SHA-3.

- **Private Exponent Generation**: [GenerateKey](https://go.dev/pkg/crypto/rsa#GenerateKey) now uses a slightly different method to generate the private exponent (Carmichael's totient function instead of Euler's totient function). Rare applications that externally regenerate keys from prime factors alone may produce different but compatible results.

- **wasm Performance**: Public and private key operations are now twice as fast on wasm.

#### crypto/tls

- **Encrypted Client Hello (ECH)**: The TLS server now supports Encrypted Client Hello. This feature can be enabled by populating the [Config.EncryptedClientHelloKeys](https://go.dev/pkg/crypto/tls#Config.EncryptedClientHelloKeys) field.

- **Post-Quantum Key Exchange**: The new post-quantum [X25519MLKEM768](https://go.dev/pkg/crypto/tls#X25519MLKEM768) key exchange mechanism is now supported and enabled by default when [Config.CurvePreferences](https://go.dev/pkg/crypto/tls#Config.CurvePreferences) is `nil`. The [GODEBUG setting](https://go.dev/doc/godebug) `tlsmlkem=0` reverts the default. This can be useful when dealing with buggy TLS servers that mishandle large records, leading to timeouts during the handshake (see [TLS post-quantum TL;DR fail](https://tldr.fail/)).

- **Removal of Experimental Feature**: Support for the experimental `X25519Kyber768Draft00` key exchange has been removed.

- **Key Exchange Ordering**: Key exchange ordering is now handled entirely by the `crypto/tls` package. The order of [Config.CurvePreferences](https://go.dev/pkg/crypto/tls#Config.CurvePreferences) is now ignored, and its contents are only used to determine which key exchanges to enable when the field is populated.

- **Client Hello Extensions**: The new [ClientHelloInfo.Extensions](https://go.dev/pkg/crypto/tls#ClientHelloInfo.Extensions) field lists the IDs of the extensions received in the Client Hello message. This can be useful for fingerprinting TLS clients.

#### crypto/x509

- **Removal of SHA-1 Support**: The `x509sha1` [GODEBUG setting](https://go.dev/doc/godebug) has been removed. [Certificate.Verify](https://go.dev/pkg/crypto/x509#Certificate.Verify) no longer supports SHA-1 based signatures.

- **Interface Implementations**: [OID](https://go.dev/pkg/crypto/x509#OID) now implements the [encoding.BinaryAppender](https://go.dev/pkg/encoding#BinaryAppender) and [encoding.TextAppender](https://go.dev/pkg/encoding#TextAppender) interfaces.

- **Certificate Policies**: The default certificate policies field has changed from [Certificate.PolicyIdentifiers](https://go.dev/pkg/crypto/x509#Certificate.PolicyIdentifiers) to [Certificate.Policies](https://go.dev/pkg/crypto/x509#Certificate.Policies). When parsing certificates, both fields will be populated, but when creating certificates, policies will now be taken from the `Certificate.Policies` field instead of the `Certificate.PolicyIdentifiers` field. This change can be inverted with the [GODEBUG setting](https://go.dev/doc/godebug) `x509usepolicies=0`.

- **Serial Number Generation**: [CreateCertificate](https://go.dev/pkg/crypto/x509#CreateCertificate) will now generate a serial number using an RFC 5280 compliant method when passed a template with a `nil` [Certificate.SerialNumber](https://go.dev/pkg/crypto/x509#Certificate.SerialNumber) field, instead of failing.

- **Policy Validation**: [Certificate.Verify](https://go.dev/pkg/crypto/x509#Certificate.Verify) now supports policy validation, as defined in RFC 5280 and RFC 9618. The new [VerifyOptions.CertificatePolicies](https://go.dev/pkg/crypto/x509#VerifyOptions.CertificatePolicies) field can be set to an acceptable set of policy [OID](https://go.dev/pkg/crypto/x509#OID)s. Only certificate chains with valid policy graphs will be returned from [Certificate.Verify](https://go.dev/pkg/crypto/x509#Certificate.Verify).

- **Key Marshaling Improvements**: [MarshalPKCS8PrivateKey](https://go.dev/pkg/crypto/x509#MarshalPKCS8PrivateKey) now returns an error instead of marshaling an invalid RSA key. ([MarshalPKCS1PrivateKey](https://go.dev/pkg/crypto/x509#MarshalPKCS1PrivateKey) has no error return, and its behavior when provided invalid keys continues to be undefined.)

- **Key Parsing Improvements**: [ParsePKCS1PrivateKey](https://go.dev/pkg/crypto/x509#ParsePKCS1PrivateKey) and [ParsePKCS8PrivateKey](https://go.dev/pkg/crypto/x509#ParsePKCS8PrivateKey) now use and validate the encoded CRT values, so they might reject invalid RSA keys that were previously accepted. Use the [GODEBUG setting](https://go.dev/doc/godebug) `x509rsacrt=0` to revert to recomputing the CRT values.

#### debug/elf

The [debug/elf](https://go.dev/pkg/debug/elf) package adds support for handling symbol versions in dynamic ELF (Executable and Linkable Format) files.

- The new [File.DynamicVersions](https://go.dev/pkg/debug/elf#File.DynamicVersions) method returns a list of dynamic versions defined in the ELF file.
- The new [File.DynamicVersionNeeds](https://go.dev/pkg/debug/elf#File.DynamicVersionNeeds) method returns a list of dynamic versions needed by this ELF file that are defined in other ELF objects.
- The new [Symbol.HasVersion](https://go.dev/pkg/debug/elf#Symbol) and [Symbol.VersionIndex](https://go.dev/pkg/debug/elf#Symbol) fields indicate the version of a symbol.

#### encoding

Two new interfaces, [TextAppender](https://go.dev/pkg/encoding#TextAppender) and [BinaryAppender](https://go.dev/pkg/encoding#BinaryAppender), have been introduced to append the textual or binary representation of an object to a byte slice. These interfaces provide the same functionality as [TextMarshaler](https://go.dev/pkg/encoding#TextMarshaler) and [BinaryMarshaler](https://go.dev/pkg/encoding#BinaryMarshaler), but instead of allocating a new slice each time, they append the data directly to an existing slice. These interfaces are now implemented by standard library types that already implemented `TextMarshaler` and/or `BinaryMarshaler`.

#### go/types

All `go/types` data structures that expose sequences using a pair of methods such as `Len() int` and `At(int) T` now also have methods that return iterators, allowing you to simplify code such as:

```go
// Old way
params := fn.Type.(*types.Signature).Params()
for i := 0; i < params.Len(); i++ {
   use(params.At(i))
}

// New way
for param := range fn.Signature().Params().Variables() {
   use(param)
}
```

These methods include: [Interface.EmbeddedTypes](https://go.dev/pkg/go/types#Interface.EmbeddedTypes), [Interface.ExplicitMethods](https://go.dev/pkg/go/types#Interface.ExplicitMethods), [Interface.Methods](https://go.dev/pkg/go/types#Interface.Methods), [MethodSet.Methods](https://go.dev/pkg/go/types#MethodSet.Methods), [Named.Methods](https://go.dev/pkg/go/types#Named.Methods), [Scope.Children](https://go.dev/pkg/go/types#Scope.Children), [Struct.Fields](https://go.dev/pkg/go/types#Struct.Fields), [Tuple.Variables](https://go.dev/pkg/go/types#Tuple.Variables), [TypeList.Types](https://go.dev/pkg/go/types#TypeList.Types), [TypeParamList.TypeParams](https://go.dev/pkg/go/types#TypeParamList.TypeParams), and more.

#### hash Packages

Values returned by the following `hash` package functions now implement the [encoding.BinaryAppender](https://go.dev/pkg/encoding#BinaryAppender) interface:

- [hash/adler32.New](https://go.dev/pkg/hash/adler32#New)
- [hash/crc32.New](https://go.dev/pkg/hash/crc32#New) and [hash/crc32.NewIEEE](https://go.dev/pkg/hash/crc32#NewIEEE)
- [hash/crc64.New](https://go.dev/pkg/hash/crc64#New)
- [hash/fnv.New32](https://go.dev/pkg/hash/fnv#New32), [hash/fnv.New32a](https://go.dev/pkg/hash/fnv#New32a), [hash/fnv.New64](https://go.dev/pkg/hash/fnv#New64), [hash/fnv.New64a](https://go.dev/pkg/hash/fnv#New64a), [hash/fnv.New128](https://go.dev/pkg/hash/fnv#New128), and [hash/fnv.New128a](https://go.dev/pkg/hash/fnv#New128a)

#### hash/maphash

The new [Comparable](https://go.dev/pkg/hash/maphash#Comparable) and [WriteComparable](https://go.dev/pkg/hash/maphash#WriteComparable) functions can compute the hash of any comparable value. These make it possible to hash anything that can be used as a Go map key.

#### log/slog

- The new [DiscardHandler](https://go.dev/pkg/log/slog#DiscardHandler) is a handler that is never enabled and always discards its output.
- [Level](https://go.dev/pkg/log/slog#Level) and [LevelVar](https://go.dev/pkg/log/slog#LevelVar) now implement the [encoding.TextAppender](https://go.dev/pkg/encoding#TextAppender) interface.

#### math/big

[Float](https://go.dev/pkg/math/big#Float), [Int](https://go.dev/pkg/math/big#Int), and [Rat](https://go.dev/pkg/math/big#Rat) now implement the [encoding.TextAppender](https://go.dev/pkg/encoding#TextAppender) interface.

#### math/rand

Calls to the deprecated top-level [Seed](https://go.dev/pkg/math/rand#Seed) function no longer have any effect. To restore the old behavior, use the [GODEBUG setting](https://go.dev/doc/godebug) `randseednop=0`. For more background, see [proposal #67273](https://go.dev/issue/67273).

#### math/rand/v2

[ChaCha8](https://go.dev/pkg/math/rand/v2#ChaCha8) and [PCG](https://go.dev/pkg/math/rand/v2#PCG) now implement the [encoding.BinaryAppender](https://go.dev/pkg/encoding#BinaryAppender) interface.

#### net

- **MPTCP Support**: [ListenConfig](https://go.dev/pkg/net#ListenConfig) now uses MPTCP by default on systems where it is supported (currently Linux only).
- **IP Interface**: [IP](https://go.dev/pkg/net#IP) now implements the [encoding.TextAppender](https://go.dev/pkg/encoding#TextAppender) interface.

#### net/http

- **1xx Informational Response Handling**: [Transport](https://go.dev/pkg/net/http#Transport) limit on 1xx informational responses received in response to a request has changed. It previously aborted a request and returned an error after receiving more than 5 1xx responses. It now returns an error if the total size of all 1xx responses exceeds the [Transport.MaxResponseHeaderBytes](https://go.dev/pkg/net/http#Transport.MaxResponseHeaderBytes) configuration setting. In addition, when a request has a [net/http/httptrace.ClientTrace.Got1xxResponse](https://go.dev/pkg/net/http/httptrace#ClientTrace.Got1xxResponse) trace hook, there is now no limit on the total number of 1xx responses. The `Got1xxResponse` hook may return an error to abort a request.

- **HTTP/2 Configuration**: [Transport](https://go.dev/pkg/net/http#Transport) and [Server](https://go.dev/pkg/net/http#Server) now have an `HTTP2` field which permits configuring HTTP/2 protocol settings.

- **Protocol Configuration**: The new [Server.Protocols](https://go.dev/pkg/net/http#Server.Protocols) and [Transport.Protocols](https://go.dev/pkg/net/http#Transport.Protocols) fields provide a simple way to configure what HTTP protocols a server or client use.

- **Unencrypted HTTP/2**: The server and client may be configured to support unencrypted HTTP/2 connections. When [Server.Protocols](https://go.dev/pkg/net/http#Server.Protocols) contains `UnencryptedHTTP2`, the server will accept HTTP/2 connections on unencrypted ports. The server can accept both HTTP/1 and unencrypted HTTP/2 on the same port. When [Transport.Protocols](https://go.dev/pkg/net/http#Transport.Protocols) contains `UnencryptedHTTP2` and does not contain `HTTP1`, the transport will use unencrypted HTTP/2 for `http://` URLs. If the transport is configured to use both HTTP/1 and unencrypted HTTP/2, it will use HTTP/1.

- **RFC 9113 Support**: Unencrypted HTTP/2 support uses "HTTP/2 with Prior Knowledge" (RFC 9113, section 3.3). The deprecated `"Upgrade: h2c"` header is not supported.

#### net/netip

[Addr](https://go.dev/pkg/net/netip#Addr), [AddrPort](https://go.dev/pkg/net/netip#AddrPort), and [Prefix](https://go.dev/pkg/net/netip#Prefix) now implement the [encoding.BinaryAppender](https://go.dev/pkg/encoding#BinaryAppender) and [encoding.TextAppender](https://go.dev/pkg/encoding#TextAppender) interfaces.

#### net/url

[URL](https://go.dev/pkg/net/url#URL) now also implements the [encoding.BinaryAppender](https://go.dev/pkg/encoding#BinaryAppender) interface.

#### os/user

- **Windows Nano Server Support**: On Windows, [Current](https://go.dev/pkg/os/user#Current) can now be used in Windows Nano Server. The implementation has been updated to avoid using functions from the `NetApi32` library, which is not available in Nano Server.

- **Service Account Support**: On Windows, [Current](https://go.dev/pkg/os/user#Current), [Lookup](https://go.dev/pkg/os/user#Lookup), and [LookupId](https://go.dev/pkg/os/user#LookupId) now support the following built-in service user accounts:
  - `NT AUTHORITY\SYSTEM`
  - `NT AUTHORITY\LOCAL SERVICE`
  - `NT AUTHORITY\NETWORK SERVICE`

- **Performance Improvements**: On Windows, [Current](https://go.dev/pkg/os/user#Current) has been made considerably faster when the current user is joined to a slow domain, which is the usual case for many corporate users. The new implementation performance is now in the order of milliseconds, compared to the previous implementation which could take several seconds, or even minutes, to complete.

- **Impersonated User Support**: On Windows, [Current](https://go.dev/pkg/os/user#Current) now returns the process owner user when the current thread is impersonating another user. Previously, it returned an error.

#### regexp

[Regexp](https://go.dev/pkg/regexp#Regexp) now implements the [encoding.TextAppender](https://go.dev/pkg/encoding#TextAppender) interface.

#### runtime

The [GOROOT](https://go.dev/pkg/runtime#GOROOT) function is now deprecated. In new code, prefer to use the system path to locate the "go" binary, and use `go env GOROOT` to find its `GOROOT`.

#### sync

The implementation of [sync.Map](https://go.dev/pkg/sync#Map) has been changed, improving performance, particularly for map modifications. For instance, modifications of disjoint sets of keys are much less likely to contend on larger maps, and there is no longer any warm-up time required to achieve low-contention loads from the map.

If you encounter any problems, set `GOEXPERIMENT=nosynchashtriemap` at build time to switch back to the old implementation and please [file an issue](https://go.dev/issue/new).

#### testing

- **[T.Context](https://go.dev/pkg/testing#T.Context) and [B.Context](https://go.dev/pkg/testing#B.Context)**: New methods that return a context that is canceled after the test completes and before test cleanup functions run.

- **[T.Chdir](https://go.dev/pkg/testing#T.Chdir) and [B.Chdir](https://go.dev/pkg/testing#B.Chdir)**: New methods that can be used to change the working directory for the duration of a test or benchmark.

#### text/template

Templates now support range-over-func and range-over-int.

#### time

[Time](https://go.dev/pkg/time#Time) now implements the [encoding.BinaryAppender](https://go.dev/pkg/encoding#BinaryAppender) and [encoding.TextAppender](https://go.dev/pkg/encoding#TextAppender) interfaces.

#### crypto Packages

Values returned by [crypto/sha1.New](https://go.dev/pkg/crypto/sha1#New), [crypto/sha256.New](https://go.dev/pkg/crypto/sha256#New), [crypto/sha256.New224](https://go.dev/pkg/crypto/sha256#New224), [crypto/sha512.New](https://go.dev/pkg/crypto/sha512#New), [crypto/sha512.New384](https://go.dev/pkg/crypto/sha512#New384), [crypto/sha512.New512_224](https://go.dev/pkg/crypto/sha512#New512_224), and [crypto/sha512.New512_256](https://go.dev/pkg/crypto/sha512#New512_256) now also implement the [encoding.BinaryAppender](https://go.dev/pkg/encoding#BinaryAppender) interface.

#### crypto/subtle

The new [WithDataIndependentTiming](https://go.dev/pkg/crypto/subtle#WithDataIndependentTiming) function allows the user to run a function with architecture-specific features enabled which guarantee specific instructions are data value timing invariant. This can be used to make sure that code designed to run in constant time is not optimized by CPU-level features such that it operates in variable time. Currently, `WithDataIndependentTiming` uses the `PSTATE.DIT` bit on arm64, and is a no-op on all other architectures. The [GODEBUG setting](https://go.dev/doc/godebug) `dataindependenttiming=1` enables the DIT mode for the entire Go program.

[XORBytes](https://go.dev/pkg/crypto/subtle#XORBytes) output must overlap either completely or not at all with the inputs. Previously, the behavior was otherwise undefined, whereas `XORBytes` will now panic.

#### archive

The `(*Writer).AddFS` implementations in both `archive/zip` and `archive/tar` now write a directory header for an empty directory.

## Platform Support

### Linux

Go 1.24 requires Linux kernel version 3.2 or later, as announced in the [Go 1.23 release notes](https://go.dev/doc/go1.23#linux).

### macOS (Darwin)

Go 1.24 is the last release that will run on macOS 11 Big Sur. Go 1.25 will require macOS 12 Monterey or later.

### WebAssembly

- **go:wasmexport**: Added the `go:wasmexport` compiler directive, allowing Go programs to export functions to the WebAssembly host.

- **WASI Preview 1 reactor/library**: On WebAssembly System Interface Preview 1 (`GOOS=wasip1 GOARCH=wasm`), Go 1.24 supports building a Go program as a [reactor/library](https://github.com/WebAssembly/WASI/blob/63a46f61052a21bfab75a76558485cf097c0dbba/legacy/application-abi.md#current-unstable-abi) by specifying the `-buildmode=c-shared` build flag.

- **More Supported Types**: More types are now permitted as argument or result types for `go:wasmimport` and `go:wasmexport` functions. Specifically, `bool`, `string`, `uintptr`, and pointers to certain types are allowed (see the [documentation](https://go.dev/pkg/cmd/compile#hdr-WebAssembly_Directives) for detail), along with 32-bit and 64-bit integer and float types, and `unsafe.Pointer`, which are already allowed. These types are also allowed as argument or result types for `go:wasmexport` functions.

- **Support Files Location Change**: The support files for WebAssembly have been moved from `misc/wasm` to `lib/wasm`.

- **Initial Memory Optimization**: The initial memory size has been reduced significantly, especially for small WebAssembly applications.

### Windows

The 32-bit `windows/arm` port (`GOOS=windows GOARCH=arm`) has been marked broken. See [issue #70705](https://go.dev/issue/70705) for details.

## References

For more details, please refer to the official release notes: [Go 1.24 Release Notes](https://go.dev/doc/go1.24)
