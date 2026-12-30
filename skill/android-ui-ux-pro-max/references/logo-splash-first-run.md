# Logo, splash screen, first start, what's new

Working code for everything here is in `templates/starter-app/`. Search: `--domain complete-screens "splash"`, `"first run"`, `"whats new"`.

## Animated logo in XML

Files: `drawable/ic_logo.xml` (still), `drawable/logo_animated.xml` (`<animated-vector>`), `drawable/ic_launcher_foreground.xml`.

1. Draw the brand's own mark in a 108 x 108 viewport. Do not keep the starter's graduation cap in another kind of app, and do not copy another app's logo.
2. Keep it inside a circle of radius 36 for the splash screen and radius 33 for the launcher icon. Everything outside is cropped.
3. Give each part that moves its own `<group>` with a `name` and a pivot: badge, mark, one accent.
4. Animate `scaleX`, `scaleY`, `rotation`, `translateX`, `translateY` on groups, `trimPathEnd` and `fillAlpha` on paths. Two or three movements are enough. Stay under 1000 ms.
5. The start values go into the vector itself (`scaleX="0"`), otherwise the finished logo flashes first.
6. Use `@color/` values that are the same in light and dark (`md_theme_*Fixed*`), and check the logo on every background it is shown on.
7. Show it with `app:srcCompat` and start it with `((Animatable) image.getDrawable()).start()`. If the user turned animations off, Android jumps to the end by itself.

## Splash screen

- Dependency `androidx.core:core-splashscreen`. Theme parent `Theme.SplashScreen`, set on the launcher Activity only.
- `SplashScreen.installSplashScreen(this)` comes before `super.onCreate()`. It applies the app theme again, so dynamic colors must be applied again after it.
- The icon moves only on Android 12 and newer. Older versions need a still drawable: `values/drawables.xml` and `values-v31/drawables.xml` define `splash_logo`.
- The system removes the splash with the first frame. `AnimatedLogo.finishOnSplash` waits for the rest of the animation. This makes a fast start up to a second longer; leave it out if start time matters more.
- `windowSplashScreenBackground` equals the first screen's background, or the change flashes.
- Never build a separate SplashActivity with a timer.
- A theme chosen inside the app reaches the splash only through `UiModeManager.setApplicationNightMode` (Android 12+), see `ThemeManager`.

## First start

Order: introduction, privacy policy, permissions. `WelcomeFragment` fills the window; `MainActivity` builds the app afterwards.

- Save that it is done, and the current step for rotation.
- The privacy text must describe what this app really does. The starter's text is a sample: tell the user to replace it. Never invent legal claims.
- Explain a permission before the system dialog appears, offer "Not now", and continue after either answer. Ask only for what the app uses. Camera, location and similar permissions belong to the moment they are needed.
- `POST_NOTIFICATIONS` exists from Android 13. Older versions skip the step.

## What's new

- `WhatsNewSheet` appears once after an update (`versionCode` is higher than the last one seen), never for a new user, and can be opened from the settings.
- Raise `versionCode` and rewrite the `whats_new_*` arrays with each release. Three short entries are enough.

## Settings that do not look empty

- App card with logo, name and version on top; it opens About.
- One rounded card per group, `item_setting` rows with an icon tile, a 2dp gap between rows.
- One tile color per group, from theme roles.
- The summary shows the current value. The whole row toggles a switch and is announced as one switch.
