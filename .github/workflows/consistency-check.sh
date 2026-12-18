#!/usr/bin/env bash

IGNORE_FILES="来杯咖啡.md"
EN_DIR="i18n/en/docusaurus-plugin-content-docs/current"

# Convert IGNORE_FILES to array
IFS=' ' read -r -a ignore_array <<< "$IGNORE_FILES"

# 1. Forward check: every Chinese doc in docs/ must have a corresponding English doc
missing_files=0
while IFS= read -r file; do
  rel_path="${file#docs/}"

  should_ignore=0
  for ignore_file in "${ignore_array[@]}"; do
    if [[ -n "$ignore_file" && "$rel_path" == *"$ignore_file" ]]; then
      should_ignore=1
      break
    fi
  done

  if [ $should_ignore -eq 1 ]; then
    echo "Ignoring file: ${rel_path}"
    continue
  fi

  if [ ! -f "${EN_DIR}/${rel_path}" ]; then
    echo "Missing English translation for: ${rel_path}"
    missing_files=$((missing_files + 1))
  fi
done < <(find docs -name "*.md" -type f)

# 2. Reverse check: every English doc must have a corresponding Chinese doc in docs/
orphan_files=0
while IFS= read -r en_file; do
  rel_path="${en_file#${EN_DIR}/}"
  if [ ! -f "docs/${rel_path}" ]; then
    echo "Orphan English file without Chinese counterpart: ${rel_path}"
    orphan_files=$((orphan_files + 1))
  fi
done < <(find "${EN_DIR}" -name "*.md" -type f)

if [ $missing_files -gt 0 ] || [ $orphan_files -gt 0 ]; then
  echo "Error: Found ${missing_files} missing English translations and ${orphan_files} orphan English files"
  exit 1
fi
