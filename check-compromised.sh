#!/bin/bash
# check-compromised.sh
# Scans project, global npm, and VS Code extensions for known malicious versions

# List of compromised versions
versions=(
  "ansi-styles@6.2.2"
  "debug@4.4.2"
  "chalk@5.6.1"
  "supports-color@10.2.1"
  "strip-ansi@7.1.1"
  "ansi-regex@6.2.1"
  "wrap-ansi@9.0.1"
  "color-convert@3.1.1"
  "color-name@2.0.1"
  "is-arrayish@0.3.3"
  "slice-ansi@7.1.1"
  "color@5.0.1"
  "color-string@2.1.1"
  "simple-swizzle@0.2.3"
  "supports-hyperlinks@4.1.1"
  "has-ansi@6.0.1"
  "chalk-template@1.1.1"
  "backslash@0.2.1"
  "error-ex@1.3.3"
)

echo "🔍 Checking for compromised packages..."

# --- 1. Check project node_modules and lock files ---
if [ -f "package-lock.json" ] || [ -f "yarn.lock" ] || [ -f "pnpm-lock.yaml" ]; then
  echo "📂 Checking project lock files..."
  for v in "${versions[@]}"; do
    grep -q "$v" package-lock.json 2>/dev/null && echo "⚠️ Found $v in package-lock.json"
    grep -q "$v" yarn.lock 2>/dev/null && echo "⚠️ Found $v in yarn.lock"
    grep -q "$v" pnpm-lock.yaml 2>/dev/null && echo "⚠️ Found $v in pnpm-lock.yaml"
  done
else
  echo "📂 No lock file found in this project."
fi

echo ""

# --- 2. Check global npm packages ---
echo "🌍 Checking global npm packages..."
for v in "${versions[@]}"; do
  npm ls -g --depth=3 "$v" >/dev/null 2>&1 && echo "⚠️ Found $v in global npm"
done
echo ""

# --- 3. Check VS Code extensions ---
EXT_DIR="$HOME/.vscode/extensions"
if [ -d "$EXT_DIR" ]; then
  echo "🧩 Checking VS Code extensions..."
  for v in "${versions[@]}"; do
    grep -R "$v" "$EXT_DIR" >/dev/null 2>&1 && echo "⚠️ Found $v in VS Code extensions"
  done
else
  echo "🧩 No VS Code extensions directory found."
fi

echo ""
echo "✅ Scan complete."
