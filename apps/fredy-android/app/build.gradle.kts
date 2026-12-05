import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "br.com.nexsyn.fredy"
    compileSdk = 35

    defaultConfig {
        applicationId = "br.com.nexsyn.fredy"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0"
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        debug {
            isDebuggable = true
            buildConfigField("String", "GESTOR_URL", "\"${urlGestorOu("https://gestor.homologacao.jiffy.run")}\"")
        }
        release {
            isMinifyEnabled = true
            buildConfigField("String", "GESTOR_URL", "\"${urlGestorOu("https://app.jiffy.run")}\"")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

fun urlGestorOu(padrao: String): String {
    val localProps = Properties()
    val localFile = rootProject.file("local.properties")
    if (localFile.exists()) localFile.inputStream().use { localProps.load(it) }
    return listOf(
        project.findProperty("gestorUrl") as String?,
        localProps.getProperty("gestorUrl"),
    ).mapNotNull { it?.trim()?.takeIf(String::isNotEmpty) }.firstOrNull() ?: padrao
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
    implementation("com.google.zxing:core:3.5.3")
    testImplementation("junit:junit:4.13.2")
}
