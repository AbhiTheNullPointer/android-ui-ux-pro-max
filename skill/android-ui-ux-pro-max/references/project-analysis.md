# Project analysis checklist

Inspect before editing (the `analyze` command automates most of this; confirm unusual setups by reading files):

1. `settings.gradle(.kts)`: modules included, plugin management.
2. `build.gradle(.kts)` (root and app) and `gradle/libs.versions.toml`: minSdk, targetSdk, compileSdk, `com.google.android.material:material` version, AppCompat, ConstraintLayout, RecyclerView, `viewBinding`, Kotlin plugin, Compose flags.
3. `AndroidManifest.xml`: application theme, activities, launcher activity, permissions, `enableOnBackInvokedCallback`.
4. Java source tree: Activities/Fragments, adapters, ViewModels, navigation approach (Navigation component, manual fragments, multiple activities), DI.
5. `res/layout*`, `res/drawable*`, `res/menu`, `res/navigation`, `res/font`.
6. `res/values/{themes,styles,colors,dimens,strings}.xml` and `res/values-night/`.
7. Existing custom views and third-party UI libraries.

Decide and state: Java or Kotlin? XML or Compose? Material version and what it supports? Which theme parent? What must be preserved?

Stop and ask if: the project is Compose-only, Kotlin-only with no Java, minSdk < 23 and Material 1.14+ is wanted, or the build tooling looks broken.
