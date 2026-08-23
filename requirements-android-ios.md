# rn-build-cli — Android and iOS CLI Specification

## Goal

Publish a production-quality npm CLI that lets developers build React Native and Expo applications for **Android and iOS** without manually memorizing Gradle, Xcode, CocoaPods, or EAS commands.

The package must be installable globally or executable through npx:

```bash
npm install -g rn-build-cli
npx rn-build-cli
```

The developer experience should feel close to Flutter:

```bash
flutter build apk --release
flutter build appbundle --release
flutter build ipa --release
```

should have equivalent commands such as:

```bash
rn-build-cli android apk --release
rn-build-cli android aab --release
rn-build-cli ios ipa --release
```

## Supported command structure

Use explicit platform namespaces for new commands. Keep the shorter Android commands as backwards-compatible aliases where practical.

### Android — React Native CLI

```bash
rn-build-cli android apk --debug
rn-build-cli android apk --release
rn-build-cli android aab --release
```

Backwards-compatible aliases:

```bash
rn-build-cli apk --debug
rn-build-cli apk --release
rn-build-cli aab --release
```

### iOS — React Native CLI

```bash
rn-build-cli ios simulator --debug
rn-build-cli ios simulator --release
rn-build-cli ios build --debug
rn-build-cli ios build --release
rn-build-cli ios archive --release
rn-build-cli ios ipa --release
```

The commands have these meanings:

| Command | Output or action |
| --- | --- |
| `ios simulator` | Build a simulator `.app` using the selected scheme and simulator SDK. |
| `ios build` | Build a device `.app` for development or release testing. |
| `ios archive` | Create an `.xcarchive` using Xcode's archive workflow. |
| `ios ipa` | Archive and export an installable `.ipa`; signing and export options must be validated. |

### Expo and EAS

```bash
rn-build-cli expo android apk
rn-build-cli expo android aab
rn-build-cli expo ios simulator
rn-build-cli expo ios ipa
```

Optional compatibility aliases may be supported:

```bash
rn-build-cli expo apk
rn-build-cli expo aab
```

The Expo commands must use EAS Build and clearly explain when an Expo account, EAS CLI, EAS project configuration, Apple credentials, Android credentials, or a paid Apple Developer account is required.

### Utility commands

```bash
rn-build-cli doctor
rn-build-cli clean
rn-build-cli --version
rn-build-cli --help
```

Every command must support `--verbose` where detailed underlying command output is useful.

## Core technical requirements

Build a real Node.js CLI, not shell aliases. Use JavaScript or TypeScript with Commander or another reliable argument parser. Use cross-platform process execution without passing user input through an unsafe shell. Capture exit codes, preserve meaningful command output, validate prerequisites before starting a build, and provide beginner-friendly explanations for Gradle, Xcode, CocoaPods, signing, and EAS failures.

The CLI must work as far as the underlying platform permits on Windows, macOS, and Linux. Android native builds must work on all three operating systems when the Android toolchain is installed. Native iOS builds require macOS and Xcode; Windows and Linux users must receive a clear explanation and may use Expo EAS remote iOS builds instead.

Colors, spinners, and progress indicators must only be enabled when the terminal supports them. Non-interactive environments must receive plain readable output.

## Project detection

Automatically detect the current project type from the working directory. Do not require users to specify a project type unless detection fails.

Inspect at least:

```text
package.json
app.json
app.config.js
app.config.ts
android/
ios/
ios/Podfile
ios/*.xcodeproj
ios/*.xcworkspace
```

Detect these project types:

1. React Native CLI with native Android and/or iOS directories.
2. Expo Managed without generated native directories.
3. Expo Prebuild/Bare with Expo configuration and generated native directories.
4. Unknown or incomplete project.

Detection must also inspect dependencies for `react-native`, `expo`, `@expo/cli`, and relevant native tooling. If the project contains multiple schemes, flavors, or targets, expose options such as `--scheme`, `--configuration`, `--workspace`, `--project`, `--target`, and `--variant` instead of guessing silently.

When detection fails, print the files and dependencies that were checked and show how the user can explicitly specify the project type.

## Android native builds

For a React Native CLI project, use the project-local Gradle wrapper under `android/`. Do not assume a globally installed Gradle executable.

```bash
rn-build-cli android apk --debug
# android/gradlew assembleDebug

rn-build-cli android apk --release
# android/gradlew assembleRelease

rn-build-cli android aab --release
# android/gradlew bundleRelease
```

Use `gradlew.bat` on Windows and `gradlew` on macOS or Linux. Support project flavors and variants through options such as:

```bash
rn-build-cli android apk --release --variant freeRelease
rn-build-cli android aab --release --variant productionRelease
```

After a successful build, search standard output directories and report the artifact:

```text
✓ Build successful

Platform: Android
Type: Release APK
File: android/app/build/outputs/apk/release/app-release.apk
Size: 24.8 MB
Build time: 1m 42s
```

Support APK and AAB artifact discovery when flavors change the output path. Never claim success unless the expected artifact exists.

## iOS native builds

Native iOS builds must run only on macOS with Xcode and the required Apple command-line tools. Use `xcodebuild` rather than hardcoded shell aliases. Discover the workspace, project, scheme, configuration, bundle identifier, and available SDKs from the project where possible.

Before building, validate:

```text
macOS
Xcode
xcode-select
xcodebuild
Apple SDKs
CocoaPods when a Podfile exists
Ruby when CocoaPods requires it
A valid iOS scheme and target
Signing configuration for device, archive, or IPA builds
```

For a simulator build, use an appropriate simulator SDK and do not require distribution signing:

```bash
rn-build-cli ios simulator --debug
rn-build-cli ios simulator --release
```

For a device `.app` build:

```bash
rn-build-cli ios build --release
```

For an archive:

```bash
rn-build-cli ios archive --release
```

For an installable IPA:

```bash
rn-build-cli ios ipa --release
```

The iOS builder must support the following options where applicable:

```text
--scheme <name>
--workspace <path>
--project <path>
--configuration <Debug|Release>
--sdk <iphonesimulator|iphoneos>
--destination <simulator or device destination>
--export-method <app-store|ad-hoc|development|enterprise>
--export-options-plist <path>
```

If multiple `.xcworkspace` or `.xcodeproj` files exist, stop and ask the user to provide `--workspace` or `--project`; do not choose randomly. If a device archive or IPA requires signing, explain the missing team, provisioning profile, certificate, or export method in actionable language.

After a successful build, report the artifact and its size:

```text
✓ Build successful

Platform: iOS
Type: Release IPA
File: build/ios/ipa/MyApp.ipa
Size: 18.4 MB
Build time: 2m 18s
```

For simulator builds, report the `.app` path. For archives, report the `.xcarchive` path. Never confuse a simulator `.app` with a distributable IPA.

## Expo and EAS builds

Use EAS for Expo Managed and Expo Prebuild/Bare builds unless the user explicitly requests a local native workflow.

Android examples:

```bash
rn-build-cli expo android apk --profile preview
rn-build-cli expo android aab --profile production
```

iOS examples:

```bash
rn-build-cli expo ios simulator --profile development
rn-build-cli expo ios ipa --profile production
```

Automatically select sensible profiles when no profile is provided. Prefer `preview` or an internal distribution profile for APK or device-testing builds and `production` for store-oriented AAB or IPA builds. Allow `--profile <name>` to override selection.

If `eas.json` does not exist, stop and offer an explicit option such as:

```bash
rn-build-cli expo android apk --create-eas-config
rn-build-cli expo ios ipa --create-eas-config
```

Generate a reviewable default configuration rather than silently changing project files. Explain that EAS may require:

```text
Expo account and login
EAS CLI
EAS project initialization
Android credentials for Android device or store builds
Apple Developer account and Apple credentials for iOS device or store builds
An iOS bundle identifier and distribution configuration
```

The CLI must show the EAS build URL or artifact URL when available and distinguish between “build submitted”, “build running”, “build succeeded”, and “artifact downloaded”.

## Doctor command

Implement:

```bash
rn-build-cli doctor
```

The command must detect the project first and adapt severity to the selected workflow. A CLI repository with no app project should not be reported as a broken React Native application. Native Android checks are required for local Android builds. Native iOS checks are required only for local iOS builds. EAS-only projects may use remote builds without a local Android SDK or Xcode installation.

Check the following groups:

### Common checks

```text
Node.js 18+
npm, yarn, or pnpm
Git
Project package.json
React Native or Expo dependency
```

### Android checks

```text
Java/JDK
Android SDK
ANDROID_HOME
ANDROID_SDK_ROOT
ADB
Android Build Tools
Project Gradle wrapper
```

### iOS checks on macOS

```text
macOS
Xcode
xcode-select
xcodebuild
Available iOS SDKs
CocoaPods when ios/Podfile exists
Ruby when required by CocoaPods
iOS Simulator runtimes
Valid workspace, project, scheme, and target
Signing availability for archive or IPA workflows
```

### Remote Expo checks

```text
EAS CLI
Expo login or project configuration status when safely detectable
Existing eas.json
Required platform profile
```

On Windows or Linux, report native iOS as unavailable rather than pretending it is misconfigured:

```text
○ Native iOS builds — unavailable on Windows
→ Use a macOS runner for local Xcode builds or use Expo EAS for a remote iOS build.
```

Example output:

```text
rn-build-cli doctor

Project: React Native CLI

✓ Node.js 20
✓ npm 11
✓ Java 17
✓ Android SDK
✓ ANDROID_HOME
✓ ADB
✓ Gradle wrapper
○ Native iOS builds — unavailable on Windows
→ Use macOS/Xcode or Expo EAS for iOS builds.
```

Every failed check must include an actionable fix. Optional checks must be visually distinguished from required checks.

## Clean command

Implement safe platform-aware cleanup:

```bash
rn-build-cli clean
rn-build-cli clean --android
rn-build-cli clean --ios
rn-build-cli clean --all
```

The default may clean only the detected platform's generated build artifacts. Ask for confirmation before destructive operations. Support `--yes` for automation.

Android cleanup may run the project-local Gradle clean task. iOS cleanup may run `xcodebuild clean` for a validated workspace, scheme, and configuration or remove only known generated build output such as `ios/build` after confirmation.

Never delete the following unless the user explicitly requests a full cleanup:

```text
src/
android/app/src/
ios/
package.json
node_modules/
Pods/
Podfile.lock
user configuration
signing certificates or provisioning profiles
```

Do not run `pod deintegrate`, remove signing files, or delete project configuration as part of ordinary cleanup.

## CLI UX and safety

Use clear progress messages:

```text
$ rn-build-cli ios ipa --release

Detecting project...
✓ React Native CLI detected

Checking environment...
✓ macOS
✓ Xcode
✓ CocoaPods
✓ iOS scheme

Archiving release IPA...

✓ Archive completed
✓ IPA exported

IPA:
build/ios/ipa/MyApp.ipa

Build time: 2m 18s
```

Validate commands and paths before execution. Capture exit codes. Forward meaningful Gradle, Xcode, CocoaPods, codesigning, and EAS errors while translating common failures into beginner-friendly explanations.

Never pass arbitrary command strings through a shell. Use argument arrays with a cross-platform process runner. Never hardcode Android SDK, Xcode, Ruby, or CocoaPods paths. Respect environment variables and project-local wrappers.

## Recommended architecture

```text
rn-build-cli/
├── bin/
│   └── rn-build-cli.js
├── src/
│   ├── cli.js
│   ├── detector.js
│   ├── config.js
│   ├── environment.js
│   ├── commands/
│   │   ├── android.js
│   │   ├── apk.js
│   │   ├── aab.js
│   │   ├── ios.js
│   │   ├── expo.js
│   │   ├── clean.js
│   │   └── doctor.js
│   ├── builders/
│   │   ├── react-native-android.js
│   │   ├── react-native-ios.js
│   │   └── expo.js
│   └── utils/
│       ├── shell.js
│       ├── logger.js
│       ├── platform.js
│       ├── xcode.js
│       ├── cocoapods.js
│       └── artifacts.js
├── test/
│   ├── detector.test.js
│   ├── config.test.js
│   └── artifacts.test.js
├── package.json
├── README.md
├── LICENSE
├── .gitignore
└── .github/workflows/ci.yml
```

## npm package configuration

Configure `package.json` for public npm distribution. It must include:

```text
name
version
engines
files
bin
repository
homepage
bugs
keywords
license
scripts
```

The `bin` entry must make these commands work after installation:

```bash
npm install -g rn-build-cli
rn-build-cli --version
npx rn-build-cli --help
```

Use semantic versioning. Exclude `node_modules`, local logs, credentials, generated build artifacts, and temporary archives from the published package.

## Testing and publishing workflow

Document and test the complete workflow:

```bash
npm install
npm test
npm run lint
npm pack --dry-run
npm pack
```

Test the packed tarball in a clean temporary prefix on both POSIX shells and Windows PowerShell. Test the CLI directly with `node bin/rn-build-cli.js` and through `npm link`. On Windows PowerShell, document use of `rn-build-cli.cmd` if execution policy blocks the generated `.ps1` shim.

Test detection and command validation without requiring Android or iOS credentials. Use fixture projects and mocked command runners for Gradle, Xcode, CocoaPods, and EAS. Real Android and iOS builds should run in dedicated platform-specific CI jobs.

Publishing instructions must cover:

```bash
npm login
npm whoami
npm pack
npm publish
npm version patch
npm version minor
npm version major
npm deprecate rn-build-cli@<version> "reason"
```

Also document GitHub repository setup, release tags, issue tracking, and GitHub Actions CI for common tests, Windows checks, macOS Xcode checks, and Linux checks.

## Final deliverable

Produce a complete working open-source npm package containing:

1. Complete Node.js source code.
2. Android APK generation.
3. Android AAB generation.
4. Android debug and release support.
5. iOS simulator `.app` generation.
6. iOS device `.app` generation.
7. iOS `.xcarchive` generation.
8. iOS `.ipa` export support.
9. Expo/EAS Android support.
10. Expo/EAS iOS support.
11. Automatic React Native and Expo project detection.
12. Cross-platform Windows, macOS, and Linux behavior.
13. macOS/Xcode gating for native iOS workflows.
14. Environment validation through `doctor`.
15. Safe platform-aware cleanup.
16. Robust error handling and exit codes.
17. Terminal-aware logging and `--verbose` output.
18. Unit tests and platform-specific integration-test strategy.
19. README installation and usage documentation.
20. npm publishing and local `.tgz` testing instructions.
21. GitHub Actions CI.

The implementation must never imply that native iOS builds can run on Windows or Linux. It must guide those users to macOS/Xcode or Expo EAS remote builds instead.

## References

[1]: https://docs.npmjs.com/cli/v10/commands/npm-publish "npm publish documentation"
[2]: https://developer.apple.com/documentation/xcode "Apple Xcode documentation"
[3]: https://developer.apple.com/documentation/xcode/building-your-app-to-run-on-devices-or-simulators "Building apps for devices and simulators"
[4]: https://docs.expo.dev/build/introduction/ "Expo EAS Build introduction"
[5]: https://docs.expo.dev/build/setup/ "Expo EAS Build setup"
