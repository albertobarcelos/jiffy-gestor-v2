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
        versionCode = 2
        versionName = "0.2.0"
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

    applicationVariants.configureEach {
        val nomeVersao = versionName
        val ehRelease = name.contains("release", ignoreCase = true)
        outputs.configureEach {
            val saida = this as com.android.build.gradle.internal.api.BaseVariantOutputImpl
            saida.outputFileName = if (ehRelease) {
                "fredy-$nomeVersao.apk"
            } else {
                "fredy-$nomeVersao-debug.apk"
            }
        }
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
    implementation("com.sunmi:printerx:1.0.20")
    testImplementation("junit:junit:4.13.2")
}
