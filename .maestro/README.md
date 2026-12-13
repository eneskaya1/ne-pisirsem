# Maestro end-to-end flows

These flows drive the real app in **Expo Go** on an Android emulator or device.

```bash
# 1. Start an emulator (or plug in a phone with USB debugging), then the dev server:
npx expo start --android          # installs Expo Go and opens the app once
adb reverse tcp:8081 tcp:8081     # lets exp://127.0.0.1:8081 reach the dev server

# 2. Run every flow (Maestro: https://maestro.dev)
maestro test .maestro
```

Other dev server address: `maestro test -e EXPO_URL=exp://192.168.1.20:8081 .maestro`.
Only `0*.yaml` files run as tests (see `config.yaml`); `_open-app.yaml` is a shared subflow.
