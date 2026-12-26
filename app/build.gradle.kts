plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
}

val apiBaseUrl: String = (
    project.findProperty("API_BASE_URL") as String?
        ?: System.getenv("VITE_API_BASE_URL")
        ?: "https://exammaster-ai-5512.ai.studio"
).trim().trimEnd('/')

val googleWebClientId: String = (
    project.findProperty("GOOGLE_WEB_CLIENT_ID") as String?
        ?: System.getenv("GOOGLE_WEB_CLIENT_ID")
        ?: "505688508020-e7ogan9rce4i5617j145t991a7641oko.apps.googleusercontent.com"
).trim()

val firebaseWebApiKey: String = (
    project.findProperty("FIREBASE_WEB_API_KEY") as String?
        ?: System.getenv("FIREBASE_WEB_API_KEY")
        ?: "AIzaSyBqJClD_Q3Al3YuxqC2yHLYsaE6kCgjHpo"
).trim()

val appVersionCode: Int = (
    project.findProperty("VERSION_CODE") as String?
        ?: System.getenv("APP_VERSION_CODE")
        ?: "1"
).toIntOrNull()?.coerceAtLeast(1) ?: 1

val appVersionName: String = (
    project.findProperty("VERSION_NAME") as String?
        ?: System.getenv("APP_VERSION_NAME")
        ?: "1.0.0"
).trim().ifEmpty { "1.0.0" }

val keystorePath: String? = System.getenv("ANDROID_KEYSTORE_PATH")?.takeIf { it.isNotBlank() }
val keystorePassword: String? = System.getenv("ANDROID_KEYSTORE_PASSWORD")?.takeIf { it.isNotBlank() }
val keyAliasName: String? = System.getenv("ANDROID_KEY_ALIAS")?.takeIf { it.isNotBlank() }
val keyPasswordValue: String? = System.getenv("ANDROID_KEY_PASSWORD")?.takeIf { it.isNotBlank() }
val hasReleaseSigning =
    keystorePath != null &&
        keystorePassword != null &&
        keyAliasName != null &&
        keyPasswordValue != null &&
        file(keystorePath).exists()

android {
    namespace = "com.mosttest.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.mosttest.app"
        minSdk = 26
        targetSdk = 35
        versionCode = appVersionCode
        versionName = appVersionName

        buildConfigField("String", "API_BASE_URL", "\"${apiBaseUrl.replace("\"", "\\\"")}\"")
        buildConfigField("String", "GOOGLE_WEB_CLIENT_ID", "\"${googleWebClientId.replace("\"", "\\\"")}\"")
        buildConfigField("String", "FIREBASE_WEB_API_KEY", "\"${firebaseWebApiKey.replace("\"", "\\\"")}\"")
    }

    val localDebugKeystore = rootProject.file("debug.keystore")
    signingConfigs {
        getByName("debug") {
            if (localDebugKeystore.exists()) {
                storeFile = localDebugKeystore
                storePassword = "android"
                keyAlias = "androiddebugkey"
                keyPassword = "android"
            }
        }
        if (hasReleaseSigning) {
            create("release") {
                storeFile = file(keystorePath!!)
                storePassword = keystorePassword
                keyAlias = keyAliasName
                keyPassword = keyPasswordValue
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            isShrinkResources = false
            if (hasReleaseSigning) {
                signingConfig = signingConfigs.getByName("release")
            } else {
                signingConfig = signingConfigs.getByName("debug")
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            isDebuggable = true
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    val composeBom = platform(libs.androidx.compose.bom)
    implementation(composeBom)
    androidTestImplementation(composeBom)

    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons.extended)

    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.okhttp)

    // Native Android Google Sign-In (Zero WebView)
    implementation(libs.androidx.credentials)
    implementation(libs.androidx.credentials.play.services.auth)
    implementation(libs.googleid)
    implementation("com.google.android.gms:play-services-auth:21.3.0")

    // Live Razorpay Android Checkout SDK
    implementation("com.razorpay:checkout:1.6.41")

    debugImplementation(libs.androidx.compose.ui.tooling)
}
