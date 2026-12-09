# Reproduce a bug, fix it, prove it on Android

This offline habit-form fixture is a small, reproducible Mobile Harness exercise.
It deliberately accepts blank names. It contains no accounts, network permission,
production data, or third-party app libraries.

## Start with one command

```sh
npx mobile-ai-agents demo android
```

This copies source into a new `mobile-ai-demo` folder. It refuses an existing
destination and does not build, install, start an AI client, or test a device.
Use `--output NEW_DIRECTORY` to choose another new folder.

## Prerequisites

Install JDK 17+, Android SDK platform 35, build-tools 35.0.0, platform-tools,
and the standard `zip` and `patch` utilities. Start an authorized emulator/device
(API 26+). Set `ANDROID_SDK_ROOT` to your SDK. Install and connect Mobile MCP
in your coding tool for the agent-driven test steps; see [Android setup](android-device-setup.md).

## Build and reproduce

```sh
cd mobile-ai-demo
bash build.sh
adb devices
adb -s YOUR_DEVICE install --no-incremental -r build/demo.apk
adb -s YOUR_DEVICE shell am start -n dev.mobileai.demo/.MainActivity
```

Replace `YOUR_DEVICE` with the serial from `adb devices`; keep it explicit
when more than one device is connected. Tap **Save habit** without a name.
The buggy app shows `Habit saved:` — this is a failure, not a successful test.

Give your connected coding agent this request:

```text
Use /mobile-harness on this Android fixture.
Reproduce the blank-name bug on my selected device and save before evidence.
Reject empty and whitespace-only names with "Enter a habit name".
Accept "Walk daily" and clear any old success message after an invalid save.
Fix only MainActivity.java, build, reinstall on that same device, and verify
all four cases using Mobile MCP. Save screenshots and a Device Proof Report.
Do not claim PASS from source inspection or a build alone.
```

The fixture also includes a deterministic reference fix:

```sh
patch -p1 < fix.patch
bash build.sh
adb -s YOUR_DEVICE install --no-incremental -r build/demo.apk
```

The patch is a reference implementation, not evidence of an autonomous AI run.
Keep the generated public demo key in `build/` between rebuilds so updates use
the same signature. Never use it for a real app. A signature mismatch means an
older demo was signed with another key; use a separate test emulator or remove
only this synthetic demo package if its data is disposable.

## Recorded proof

[Watch the recorded CLI output and real device capture](https://github.com/salmanashraf/mobile-ai-agents/releases/download/v1.0.57/android-device-loop.mp4)
or [download screenshots, raw recordings, terminal casts, and the report](https://github.com/salmanashraf/mobile-ai-agents/releases/download/v1.0.57/android-device-proof.zip).

Verified on Pixel 9 Pro hardware, Android 16/API 36, portrait 1280 × 2856:

| Case | Before | After reference fix |
|---|---|---|
| Empty name | Incorrect `Habit saved:` | `Enter a habit name` |
| Spaces only | Not separately exercised before fix | `Enter a habit name`, no success |
| `   Walk daily` | Not separately exercised before fix | `Habit saved: Walk daily` |
| Clear a valid name and save again | Not separately exercised before fix | Error replaces the previous success |

The initial Android 17 image stalled during package operations. Final proof uses
a separate local Pixel 9 Pro emulator with Android 16; existing emulator data was
preserved. Installation uses `--no-incremental`.

With the SDK/JDK already installed, the successful APK install took 1.78 seconds,
the reference patch/build/install pass took 10.53 seconds, and the final feedback
refinement rebuild/install took 2.61 seconds. Device capture lasted 52.23 seconds.
These are single local observations, not setup benchmarks or a one-minute claim;
they exclude SDK installation, emulator preparation, and troubleshooting.

The edited video replays actual CLI output alongside device footage; verification
footage is accelerated 3×. Raw recordings and casts are in the proof archive.
This is developer-assisted verification, not an autonomous idea-to-store build.
The fixture is intentionally memory-only and is not a production habit app.
