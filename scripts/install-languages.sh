#!/bin/bash
# 採点に使う言語を、Vercel Sandbox(Ubuntu 26.04)にrootで入れる。
# setup-sandbox.mjsから実行する。入れたものは/opt/graderに置き、
# 動かし方はlib/grading/languages.tsに書く。
set -euo pipefail

KOTLIN_VERSION=2.5.0
KOTLIN_SHA256=eed3e0c994d7588d27f74e80c5623a97118006d78ed2c5bb756af97903815a27
PLAYWRIGHT_VERSION=1.63.0
ROOT=/opt/grader

export DEBIAN_FRONTEND=noninteractive
export DOTNET_CLI_HOME="$ROOT/dotnet-home" DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1
export GOCACHE="$ROOT/go-cache" GOTOOLCHAIN=local
export PLAYWRIGHT_BROWSERS_PATH="$ROOT/browsers"
mkdir -p "$ROOT"

echo "== C, C++, Java, C#, Go, PHP, Rust, Swift"
apt-get update -q
apt-get install -y -q --no-install-recommends \
  build-essential ca-certificates curl unzip \
  default-jdk-headless dotnet-sdk-10.0 golang-go php-cli php-mbstring rustc swiftlang
apt-get clean

echo "== Kotlin"
curl -fsSL -o /tmp/kotlin.zip \
  "https://github.com/JetBrains/kotlin/releases/download/v$KOTLIN_VERSION/kotlin-compiler-$KOTLIN_VERSION.zip"
echo "$KOTLIN_SHA256  /tmp/kotlin.zip" | sha256sum --check --quiet
unzip -q -o /tmp/kotlin.zip -d "$ROOT"
rm /tmp/kotlin.zip

echo "== C#のプロジェクト"
# 採点のときはインターネットにつながらないため、パッケージの復元まで済ませておく
mkdir -p "$ROOT/csharp"
cat > "$ROOT/csharp/main.csproj" <<'XML'
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net10.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>disable</Nullable>
    <InvariantGlobalization>true</InvariantGlobalization>
    <UseAppHost>false</UseAppHost>
  </PropertyGroup>
</Project>
XML
echo 'Console.WriteLine("ok");' > "$ROOT/csharp/Program.cs"
dotnet build "$ROOT/csharp" --disable-build-servers -v quiet -o /tmp/csharp-out
rm -r /tmp/csharp-out

echo "== Goの標準ライブラリ"
# 先にコンパイルしておくと、採点のときのコンパイルが速くなる
go build std

echo "== Chromium"
mkdir -p "$ROOT/web"
cd "$ROOT/web"
npm install --no-fund --no-audit "playwright@$PLAYWRIGHT_VERSION"
npx playwright install --with-deps --only-shell chromium

# 採点は一般ユーザーで動かすため、書き込めるようにする
chown -R "${SUDO_USER:-root}" "$ROOT"
