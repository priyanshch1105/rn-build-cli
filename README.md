# rn-build-cli

A cross-platform Node.js CLI that makes common React Native and Expo Android builds feel as simple as Flutter build commands.

```bash
npm install -g rn-build-cli
rn-build-cli apk --release
```

You can also run it without a global install:

```bash
npx rn-build-cli apk --release
```

## Features

`rn-build-cli` detects React Native CLI, Expo Managed, and Expo Prebuild/Bare projects from the current directory. It selects the appropriate native build workflow, forwards meaningful Gradle or EAS failures, reports generated artifacts, and keeps destructive operations behind confirmation.

| Command | Purpose |
| --- | --- |
| `rn-build-cli apk --debug` | Build a debug APK from a React Native CLI project. |
| `rn-build-cli apk --release` | Build a release APK from a React Native CLI project. |
| `rn-build-cli aab --release` | Build a release Android App Bundle from a React Native CLI project. |
| `rn-build-cli expo apk` | Submit an Expo APK build through EAS. |
| `rn-build-cli expo aab` | Submit an Expo AAB build through EAS. |
| `rn-build-cli doctor` | Check the local Android and Java build environment. |
| `rn-build-cli clean` | Run the native Gradle clean task after confirmation. |
| `rn-build-cli --version` | Print the installed version. |
| `rn-build-cli --help` | Print command help. |

Add `--verbose` after the command when you need the complete underlying Gradle or EAS output:

```bash
rn-build-cli apk --release --verbose
rn-build-cli expo aab --profile production --verbose
```

## Prerequisites

Native React Native builds require Node.js 18 or newer, a JDK compatible with the React Native version, an Android SDK with platform tools and build tools, and a project-local Gradle wrapper under `android/`. The CLI does not hardcode an Android SDK location. It checks `ANDROID_HOME`, `ANDROID_SDK_ROOT`, and common operating-system defaults.

Expo EAS builds additionally require an Expo account, the EAS CLI, an initialized EAS project, and Android credentials when EAS requests them. The CLI can invoke an installed `eas` command or use `npx` to obtain the EAS CLI. See the [Expo EAS Build documentation](https://docs.expo.dev/build/introduction/) for account and credential setup.

Run the diagnostic command from the project root:

```bash
rn-build-cli doctor
```

A failed check includes an actionable installation or configuration suggestion.

## Project detection

Detection is automatic. The CLI inspects `package.json`, Expo configuration files (`app.json`, `app.config.js`, and `app.config.ts`), and native directories such as `android/` and `ios/`.

A project with `react-native` and a native `android/` directory is treated as React Native CLI. A project with Expo markers and no native Android directory is treated as Expo Managed. An Expo project that already contains `android/` is treated as Expo Prebuild/Bare.

If the detected type does not match a command, the CLI stops with an explanation instead of running an unexpected build. For example, use `rn-build-cli expo apk` for an EAS build from an Expo project.

## React Native CLI builds

The native commands invoke the project-local Gradle wrapper rather than assuming that a global Gradle installation exists:

```bash
rn-build-cli apk --debug    # android/gradlew assembleDebug
rn-build-cli apk --release  # android/gradlew assembleRelease
rn-build-cli aab --release  # android/gradlew bundleRelease
```

On success, the CLI searches the standard `android/app/build/outputs` directories and prints the artifact path, size, artifact type, and elapsed time. The exact filename can vary when a project uses product flavors, so the CLI includes a fallback search for the generated artifact.

## Expo and EAS builds

Use the Expo namespace for EAS builds:

```bash
rn-build-cli expo apk
rn-build-cli expo aab
```

The CLI prefers the `preview` profile for APK builds when it exists and otherwise selects a sensible configured profile. AAB builds default to `production`. You can override profile selection explicitly:

```bash
rn-build-cli expo apk --profile preview
rn-build-cli expo aab --profile production
```

If `eas.json` is missing, the CLI stops rather than silently creating or guessing project configuration. To generate a reviewable starter configuration, run:

```bash
rn-build-cli expo apk --create-eas-config
```

Review the generated `eas.json`, then rerun the build. The generated configuration contains `development`, `preview`, and `production` profiles. EAS may still require project initialization, login, Android credentials, or an interactive setup step. For setup details, read the [EAS Build documentation](https://docs.expo.dev/build/setup/).

## Safe cleanup

`rn-build-cli clean` only runs the native Gradle `clean` task and requires confirmation in an interactive terminal:

```bash
rn-build-cli clean
```

For automation, explicitly acknowledge the operation:

```bash
rn-build-cli clean --yes
```

The CLI never deletes `src/`, `android/app/src/`, `ios/`, `package.json`, `node_modules/`, or user configuration as part of this command.

## Development

Clone the repository, install dependencies, and run the test suite:

```bash
git clone https://github.com/your-org/rn-build-cli.git
cd rn-build-cli
npm install
npm test
npm run lint
```

Test the CLI directly from the checkout:

```bash
node bin/rn-build-cli.js --help
node bin/rn-build-cli.js doctor
```

### Windows PowerShell notes

`npm link` creates Windows command shims such as `rn-build-cli.cmd` and `rn-build-cli.ps1`. If PowerShell reports that scripts are disabled, the link itself usually succeeded; invoke the `.cmd` shim explicitly:

```powershell
npm link
rn-build-cli.cmd --version
rn-build-cli.cmd --help
```

Alternatively, permit locally created scripts for your Windows user account:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Use the project-local Node entry point if you do not want to change PowerShell policy:

```powershell
node .\bin\rn-build-cli.js --version
node .\bin\rn-build-cli.js --help
```

Bash and PowerShell use different temporary-directory, quoting, and executable-invocation syntax. Do not paste the Bash example below directly into PowerShell. Use the PowerShell version provided after it.

To test the package exactly as npm will distribute it, create and install a packed tarball in a temporary prefix:

```bash
npm pack
TMP_DIR="$(mktemp -d)"
npm install --prefix "$TMP_DIR" ./rn-build-cli-1.0.0.tgz
"$TMP_DIR/node_modules/.bin/rn-build-cli" --help
rm -rf "$TMP_DIR"
```

On Windows PowerShell, use:

```powershell
npm pack
$tmp = Join-Path $env:TEMP "rn-build-cli-test"
New-Item -ItemType Directory -Force $tmp | Out-Null
npm install --prefix $tmp .\rn-build-cli-1.0.0.tgz
& "$tmp\node_modules\.bin\rn-build-cli.cmd" --version
& "$tmp\node_modules\.bin\rn-build-cli.cmd" --help
Remove-Item -Recurse -Force $tmp
```

## Publishing to npm

Before the first release, replace the placeholder repository, homepage, and bugs URLs in `package.json`, choose an npm package name that is available, and verify the final tarball contents:

```bash
npm login
npm whoami
npm install
npm test
npm run lint
npm pack --dry-run
npm pack
npm publish
```

For the requested initial version, set the manifest to `1.0.0` and publish from a clean, tagged commit. Future releases should use semantic versioning through npm:

```bash
npm version patch  # bug fixes: 1.0.0 -> 1.0.1
npm version minor  # backwards-compatible features: 1.0.1 -> 1.1.0
npm version major  # breaking changes: 1.1.0 -> 2.0.0
npm publish
```

`npm version` updates `package.json` and `package-lock.json`, creates a Git commit, and creates a version tag when the repository is configured normally. Push the commit and tag after reviewing them:

```bash
git push origin main --follow-tags
```

If a published version contains a serious issue, prefer publishing a fixed patch version. If deprecation is necessary, use a clear message and then publish the replacement:

```bash
npm deprecate rn-build-cli@1.0.0 "Use rn-build-cli@1.0.1 or newer; 1.0.0 has a critical build issue."
```

## GitHub Actions

The included workflow installs dependencies, runs the Node.js test suite, and performs syntax validation on pushes and pull requests. It intentionally does not attempt a real Android build because Android SDK, signing credentials, and project-specific native configuration are not available in this CLI package's unit-test job.

## License

MIT. See [LICENSE](./LICENSE).

## References

[1]: https://docs.npmjs.com/cli/v10/commands/npm-publish "npm publish documentation"
[2]: https://docs.npmjs.com/cli/v10/commands/npm-version "npm version documentation"
[3]: https://docs.expo.dev/build/introduction/ "Expo EAS Build introduction"
[4]: https://docs.expo.dev/build/setup/ "Expo EAS Build setup"
#   r n - b u i l d - c l i  
 