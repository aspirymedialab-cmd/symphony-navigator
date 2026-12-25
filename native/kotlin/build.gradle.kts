plugins {
    kotlin("jvm") version "2.0.21"
    application
}

group = "dev.symphony.webkit"
version = "0.1.0"

repositories {
    mavenCentral()
}

application {
    mainClass.set("dev.symphony.webkit.gal.MainKt")
}

kotlin {
    jvmToolchain(21)
}
