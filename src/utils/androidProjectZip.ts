import JSZip from 'jszip';

export async function generateAndroidProjectZip(): Promise<Blob> {
  const zip = new JSZip();

  // 1. Root settings.gradle.kts
  zip.file(
    'settings.gradle.kts',
    `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "ModernFurnitureDesigner"
include(":app")
`
  );

  // 2. Root build.gradle.kts
  zip.file(
    'build.gradle.kts',
    `// Top-level build file where you can add configuration options common to all sub-projects/modules.
plugins {
    id("com.android.application") version "8.2.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.22" apply false
}
`
  );

  // 3. gradle.properties
  zip.file(
    'gradle.properties',
    `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
kotlin.code.style=official
`
  );

  // 4. app/build.gradle.kts (Preserves applicationId and minSdk = 30 for Android 11+)
  zip.file(
    'app/build.gradle.kts',
    `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("kotlin-kapt")
}

android {
    namespace = "com.modernfurniture.designer"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.modernfurniture.designer" // Existing Application ID preserved
        minSdk = 30 // Minimum Android 11
        targetSdk = 34
        versionCode = 4
        versionName = "3.1.0-offline"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables {
            useSupportLibrary = true
        }
    }

    signingConfigs {
        create("release") {
            // Configure release keystore for Google Play Store bundle:
            // storeFile = file(System.getenv("KEYSTORE_PATH") ?: "my-release-key.jks")
            // storePassword = System.getenv("KEYSTORE_PASSWORD") ?: "password"
            // keyAlias = System.getenv("KEY_ALIAS") ?: "alias"
            // keyPassword = System.getenv("KEY_PASSWORD") ?: "password"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            // Outputs: app/build/outputs/bundle/release/app-release.aab
        }
        debug {
            applicationIdSuffix = ".debug"
            isDebuggable = true
            // Outputs: app/build/outputs/apk/debug/app-debug.apk
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        compose = true
    }
    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.8"
    }
    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2024.02.00"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.activity:activity-compose:1.8.2")
    implementation("androidx.navigation:navigation-compose:2.7.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.7.0")

    // Offline Room Database
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    kapt("androidx.room:room-compiler:2.6.1")

    // Offline JSON Project Files + Optional Background Sync (WorkManager)
    implementation("com.google.code.gson:gson:2.10.1")
    implementation("androidx.work:work-runtime-ktx:2.9.0")

    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.7.3")
    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.7.0")

    debugImplementation("androidx.compose.ui:ui-tooling")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
}
`
  );

  // 5. AndroidManifest.xml (Includes ACCESS_NETWORK_STATE for offline/online status + optional sync)
  zip.file(
    'app/src/main/AndroidManifest.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="Modern Furniture Designer"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.ModernFurnitureDesigner">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:theme="@style/Theme.ModernFurnitureDesigner"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>

</manifest>
`
  );

  // 6. Kotlin - FurnitureModels.kt (Projects, Customers, Estimates, Local Design Images + TypeConverters)
  zip.file(
    'app/src/main/java/com/modernfurniture/designer/model/FurnitureModels.kt',
    `package com.modernfurniture.designer.model

import androidx.room.Entity
import androidx.room.PrimaryKey
import androidx.room.TypeConverter
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken

enum class FurnitureType(val label: String) {
    WARDROBE("Wardrobe"),
    BED("Bed"),
    TABLE("Table"),
    TV_UNIT("TV Unit"),
    CABINET("Cabinet"),
    BOOKSHELF("Bookshelf"),
    MODULAR_KITCHEN("Modular Kitchen")
}

enum class KitchenLayoutType(val label: String) {
    STRAIGHT("Straight"),
    L_SHAPED("L-Shaped"),
    U_SHAPED("U-Shaped")
}

data class CutPiece(
    val id: String,
    val name: String,
    val category: String,
    val partType: String,
    val lengthInches: Double,
    val widthInches: Double,
    val thicknessMm: Int,
    val quantity: Int,
    val edgeBandingCode: String,
    val notes: String = ""
)

@Entity(tableName = "furniture_projects")
data class FurnitureProjectEntity(
    @PrimaryKey val id: String,
    val name: String,
    val type: FurnitureType,
    val widthInches: Double,
    val heightInches: Double,
    val depthInches: Double,
    val boardThicknessCarcass: Int = 18,
    val boardThicknessBack: Int = 12,
    val shelvesCount: Int = 4,
    val drawersCount: Int = 2,
    val doorsCount: Int = 2,
    val partitionsCount: Int = 1,
    val kitchenLayout: KitchenLayoutType = KitchenLayoutType.L_SHAPED,
    val wingLeftInches: Double = 72.0,
    val wingRightInches: Double = 60.0,
    val upperCabinetsEnabled: Boolean = true,
    val lowerCabinetsEnabled: Boolean = true,
    val upperShuttersCount: Int = 6,
    val upperShelvesCount: Int = 4,
    val colorHex: String = "#D8B998",
    val upperColorHex: String = "#F1EFEA",
    val materialFinish: String = "Matte Laminate",
    val customerId: String = "",
    val customerName: String = "",
    val totalEstimate: Double = 0.0,
    val pendingCloudSync: Boolean = true,
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "customers")
data class CustomerEntity(
    @PrimaryKey val id: String,
    val name: String,
    val phone: String,
    val whatsapp: String,
    val siteAddress: String,
    val city: String,
    val notes: String = "",
    val status: String = "designing",
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "estimates")
data class EstimateEntity(
    @PrimaryKey val id: String,
    val projectId: String,
    val customerId: String,
    val quotationNumber: String,
    val projectName: String,
    val subtotal: Double,
    val taxPercent: Double,
    val discount: Double,
    val totalAmount: Double,
    val advancePaid: Double,
    val balanceDue: Double,
    val pdfFilePath: String = "",
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "design_images")
data class DesignImageEntity(
    @PrimaryKey val id: String,
    val projectId: String,
    val label: String,
    val localFilePath: String,
    val source: String = "local_camera",
    val createdAt: Long = System.currentTimeMillis()
)

class RoomConverters {
    private val gson = Gson()

    @TypeConverter
    fun fromFurnitureType(v: FurnitureType): String = v.name

    @TypeConverter
    fun toFurnitureType(v: String): FurnitureType =
        runCatching { FurnitureType.valueOf(v) }.getOrDefault(FurnitureType.WARDROBE)

    @TypeConverter
    fun fromKitchenLayout(v: KitchenLayoutType): String = v.name

    @TypeConverter
    fun toKitchenLayout(v: String): KitchenLayoutType =
        runCatching { KitchenLayoutType.valueOf(v) }.getOrDefault(KitchenLayoutType.L_SHAPED)

    @TypeConverter
    fun fromCutPieceList(list: List<CutPiece>?): String = gson.toJson(list ?: emptyList<CutPiece>())

    @TypeConverter
    fun toCutPieceList(json: String?): List<CutPiece> {
        if (json.isNullOrBlank()) return emptyList()
        val type = object : TypeToken<List<CutPiece>>() {}.type
        return runCatching { gson.fromJson<List<CutPiece>>(json, type) }.getOrDefault(emptyList())
    }
}
`
  );

  // 7. Kotlin - AppDatabase.kt (Offline Room Database v4)
  zip.file(
    'app/src/main/java/com/modernfurniture/designer/db/AppDatabase.kt',
    `package com.modernfurniture.designer.db

import android.content.Context
import androidx.room.*
import com.modernfurniture.designer.model.*
import kotlinx.coroutines.flow.Flow

@Dao
interface FurnitureProjectDao {
    @Query("SELECT * FROM furniture_projects ORDER BY updatedAt DESC")
    fun getAllProjects(): Flow<List<FurnitureProjectEntity>>

    @Query("SELECT * FROM furniture_projects ORDER BY updatedAt DESC")
    suspend fun getAllProjectsSnapshot(): List<FurnitureProjectEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertProject(project: FurnitureProjectEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertProjects(projects: List<FurnitureProjectEntity>)

    @Delete
    suspend fun deleteProject(project: FurnitureProjectEntity)
}

@Dao
interface CustomerDao {
    @Query("SELECT * FROM customers ORDER BY updatedAt DESC")
    fun getAllCustomers(): Flow<List<CustomerEntity>>

    @Query("SELECT * FROM customers ORDER BY updatedAt DESC")
    suspend fun getAllCustomersSnapshot(): List<CustomerEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertCustomer(customer: CustomerEntity)

    @Delete
    suspend fun deleteCustomer(customer: CustomerEntity)
}

@Dao
interface EstimateDao {
    @Query("SELECT * FROM estimates ORDER BY updatedAt DESC")
    fun getAllEstimates(): Flow<List<EstimateEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertEstimate(estimate: EstimateEntity)

    @Delete
    suspend fun deleteEstimate(estimate: EstimateEntity)
}

@Dao
interface DesignImageDao {
    @Query("SELECT * FROM design_images WHERE projectId = :projectId ORDER BY createdAt DESC")
    fun getImagesForProject(projectId: String): Flow<List<DesignImageEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertImage(image: DesignImageEntity)

    @Delete
    suspend fun deleteImage(image: DesignImageEntity)
}

@Database(
    entities = [
        FurnitureProjectEntity::class,
        CustomerEntity::class,
        EstimateEntity::class,
        DesignImageEntity::class
    ],
    version = 4,
    exportSchema = false
)
@TypeConverters(RoomConverters::class)
abstract class AppDatabase : RoomDatabase() {
    abstract fun projectDao(): FurnitureProjectDao
    abstract fun customerDao(): CustomerDao
    abstract fun estimateDao(): EstimateDao
    abstract fun imageDao(): DesignImageDao

    companion object {
        @Volatile private var INSTANCE: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "modern_furniture_offline_db"
                )
                    .fallbackToDestructiveMigration()
                    .build()
                    .also { INSTANCE = it }
            }
        }
    }
}
`
  );

  // 8. Kotlin - LocalProjectStorage.kt (Local JSON project files + Local Images + Offline PdfDocument generation)
  zip.file(
    'app/src/main/java/com/modernfurniture/designer/storage/LocalProjectStorage.kt',
    `package com.modernfurniture.designer.storage

import android.content.Context
import android.graphics.Color
import android.graphics.Paint
import android.graphics.pdf.PdfDocument
import android.net.Uri
import com.google.gson.Gson
import com.modernfurniture.designer.model.*
import java.io.File
import java.io.FileOutputStream

object LocalProjectStorage {
    private val gson = Gson()

    fun saveProjectJsonFile(context: Context, project: FurnitureProjectEntity): File {
        val dir = File(context.filesDir, "projects").apply { mkdirs() }
        val file = File(dir, "\${project.id}.json")
        file.writeText(gson.toJson(project))
        return file
    }

    fun deleteProjectJsonFile(context: Context, projectId: String) {
        val file = File(File(context.filesDir, "projects"), "\${projectId}.json")
        if (file.exists()) file.delete()
    }

    fun copyImageToLocalStorage(context: Context, uri: Uri, imageId: String): String {
        val dir = File(context.filesDir, "design_images").apply { mkdirs() }
        val dest = File(dir, "\${imageId}.jpg")
        context.contentResolver.openInputStream(uri)?.use { input ->
            FileOutputStream(dest).use { output ->
                input.copyTo(output)
            }
        }
        return dest.absolutePath
    }

    /**
     * Generates a complete PDF Quotation & Cutting Summary entirely offline using Android PdfDocument.
     */
    fun generateOfflineQuotationPdf(
        context: Context,
        project: FurnitureProjectEntity,
        cutList: List<CutPiece>,
        customer: CustomerEntity?,
        totalCost: Double
    ): File {
        val dir = File(context.filesDir, "exports").apply { mkdirs() }
        val file = File(dir, "Quote_\${project.id}_\${System.currentTimeMillis()}.pdf")

        val pdf = PdfDocument()
        val pageInfo = PdfDocument.PageInfo.Builder(595, 842, 1).create()
        val page = pdf.startPage(pageInfo)
        val canvas = page.canvas

        val titlePaint = Paint().apply {
            color = Color.rgb(15, 23, 42)
            textSize = 18f
            isFakeBoldText = true
        }
        val bodyPaint = Paint().apply {
            color = Color.rgb(51, 65, 85)
            textSize = 11f
        }
        val boldPaint = Paint().apply {
            color = Color.rgb(2, 132, 199)
            textSize = 12f
            isFakeBoldText = true
        }

        var y = 46f
        canvas.drawText("MODERN FURNITURE DESIGNER — OFFLINE QUOTATION", 36f, y, titlePaint)
        y += 22f
        canvas.drawText("Client: \${customer?.name ?: project.customerName.ifBlank { "Walk-in Client" }}", 36f, y, bodyPaint)
        y += 16f
        canvas.drawText("Unit: \${project.name} (\${project.type.label})", 36f, y, bodyPaint)
        y += 16f
        canvas.drawText(
            "Dimensions: \${project.widthInches.toInt()}\\"W x \${project.heightInches.toInt()}\\"H x \${project.depthInches.toInt()}\\"D • \${project.boardThicknessCarcass}mm Carcass",
            36f,
            y,
            bodyPaint
        )
        y += 24f
        canvas.drawText("Cutting List (\${cutList.size} Part Groups):", 36f, y, boldPaint)
        y += 18f

        cutList.take(26).forEach { piece ->
            canvas.drawText(
                "- \${piece.name}: \${piece.lengthInches.toInt()}\\" x \${piece.widthInches.toInt()}\\" (\${piece.thicknessMm}mm) x\${piece.quantity}",
                42f,
                y,
                bodyPaint
            )
            y += 15f
        }

        y += 18f
        canvas.drawText("Estimated Grand Total: \$\${totalCost.toInt()}", 36f, y, titlePaint)
        pdf.finishPage(page)

        FileOutputStream(file).use { pdf.writeTo(it) }
        pdf.close()
        return file
    }
}
`
  );

  // 9. Kotlin - OfflineCloudSyncManager.kt (Live Online/Offline detection + Non-Destructive Merge Sync)
  zip.file(
    'app/src/main/java/com/modernfurniture/designer/sync/OfflineCloudSyncManager.kt',
    `package com.modernfurniture.designer.sync

import android.content.Context
import android.net.*
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.*
import com.modernfurniture.designer.db.AppDatabase
import com.modernfurniture.designer.model.FurnitureProjectEntity

object ConnectivityObserver {
    fun observeIsOnline(context: Context): Flow<Boolean> = callbackFlow {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager

        fun checkNow(): Boolean {
            val net = cm.activeNetwork ?: return false
            val caps = cm.getNetworkCapabilities(net) ?: return false
            return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
                caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
        }

        trySend(checkNow())

        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) { trySend(true) }
            override fun onLost(network: Network) { trySend(checkNow()) }
            override fun onCapabilitiesChanged(network: Network, caps: NetworkCapabilities) {
                trySend(
                    caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
                        caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
                )
            }
        }

        cm.registerDefaultNetworkCallback(callback)
        awaitClose { cm.unregisterNetworkCallback(callback) }
    }.distinctUntilChanged()
}

object NonDestructiveCloudSync {
    /**
     * Merges remote projects into local Room Database WITHOUT EVER deleting local projects.
     * Local data is always preserved even if absent from remote.
     */
    suspend fun mergeRemoteProjectsSafely(
        db: AppDatabase,
        remoteProjects: List<FurnitureProjectEntity>
    ): Int {
        val localMap = db.projectDao().getAllProjectsSnapshot().associateBy { it.id }
        val toUpsert = mutableListOf<FurnitureProjectEntity>()

        for (remote in remoteProjects) {
            val local = localMap[remote.id]
            if (local == null || remote.updatedAt > local.updatedAt) {
                toUpsert.add(remote.copy(pendingCloudSync = false))
            }
        }

        if (toUpsert.isNotEmpty()) {
            db.projectDao().insertProjects(toUpsert)
        }
        return toUpsert.size
    }
}
`
  );

  // 10. Kotlin - CuttingListEngine.kt
  zip.file(
    'app/src/main/java/com/modernfurniture/designer/engine/CuttingListEngine.kt',
    `package com.modernfurniture.designer.engine

import com.modernfurniture.designer.model.*
import kotlin.math.max

object CuttingListEngine {
    private fun mmToInches(mm: Int): Double = mm / 25.4

    fun generateCuttingList(project: FurnitureProjectEntity): List<CutPiece> {
        val list = mutableListOf<CutPiece>()
        val cMm = if (project.boardThicknessCarcass == 12) 12 else 18
        val tCarcass = mmToInches(cMm)
        val w = max(12.0, project.widthInches)
        val h = max(12.0, project.heightInches)
        val d = max(10.0, project.depthInches)

        when (project.type) {
            FurnitureType.WARDROBE -> {
                val skirtingH = 3.0
                val doors = max(1, project.doorsCount)
                val partitions = max(0, project.partitionsCount)
                val internalW = w - 2 * tCarcass
                val sectionW = (internalW - partitions * tCarcass) / max(1, partitions + 1)

                list.add(CutPiece("w1", "Carcass Left & Right Sides", "carcass", "carcass_side", h, d, cMm, 2, "L1 Front"))
                list.add(CutPiece("w2", "Carcass Top & Bottom", "carcass", "carcass_top_bottom", internalW, d, cMm, 2, "L1 Front"))
                list.add(CutPiece("w3", "Base Skirting Kickboard", "carcass", "skirting", internalW, skirtingH, cMm, 2, "L1 Front"))
                if (partitions > 0) {
                    list.add(CutPiece("w4", "Vertical Partitions", "carcass", "divider", h - skirtingH - 2 * tCarcass, d - 0.75, cMm, partitions, "L1 Front"))
                }
                if (project.shelvesCount > 0) {
                    list.add(CutPiece("w5", "Adjustable Shelves", "shelf", "shelf", sectionW, d - 1.0, cMm, project.shelvesCount, "L1 Front"))
                }
                list.add(CutPiece("w6", "Backing Board", "back_panel", "back_panel", h - skirtingH - 0.25, w - 0.25, 12, 1, "None"))
                list.add(CutPiece("w7", "Wardrobe Shutters", "shutter", "door", h - skirtingH - 0.25, (w / doors) - 0.125, cMm, doors, "All 4 Edges"))
                if (project.drawersCount > 0) {
                    list.add(CutPiece("w8", "Drawer Fronts", "drawer", "drawer_front", 7.0, sectionW - 0.5, cMm, project.drawersCount, "All 4 Edges"))
                    list.add(CutPiece("w9", "Drawer Box Sides", "drawer", "drawer_side", 5.5, d - 3.0, 12, project.drawersCount * 2, "L1 Top"))
                    list.add(CutPiece("w10", "Drawer Bottoms", "drawer", "drawer_bottom", d - 3.0, sectionW - 2.0, 6, project.drawersCount, "None"))
                }
            }
            FurnitureType.MODULAR_KITCHEN -> {
                val baseRun = w +
                    (if (project.kitchenLayout != KitchenLayoutType.STRAIGHT) project.wingLeftInches else 0.0) +
                    (if (project.kitchenLayout == KitchenLayoutType.U_SHAPED) project.wingRightInches else 0.0)
                val baseH = max(24.0, h - 5.5)

                if (project.lowerCabinetsEnabled) {
                    val bays = max(2, project.partitionsCount + 1)
                    list.add(CutPiece("k1", "Lower Carcass Verticals (\${project.kitchenLayout.label})", "carcass", "carcass_side", baseH, d, cMm, bays + 1, "L1 Front"))
                    list.add(CutPiece("k2", "Lower Carcass Bottom Slabs", "carcass", "carcass_top_bottom", baseRun - 2 * tCarcass, d, cMm, 1, "L1 Front"))
                    list.add(CutPiece("k3", "Countertop Support Tie Rails", "carcass", "carcass_top_bottom", baseRun - 2 * tCarcass, 4.5, cMm, 2, "L1 Front"))
                    list.add(CutPiece("k4", "Lower Backing Board", "back_panel", "back_panel", baseH, baseRun - 0.5, 12, 1, "None"))
                    if (project.doorsCount > 0) {
                        list.add(CutPiece("k5", "Lower Cabinet Shutters", "shutter", "door", baseH - 0.25, (baseRun / project.doorsCount) - 0.125, cMm, project.doorsCount, "All 4 Edges"))
                    }
                    if (project.shelvesCount > 0) {
                        list.add(CutPiece("k6", "Lower Internal Shelves", "shelf", "shelf", (baseRun / bays) - tCarcass, d - 2.0, cMm, project.shelvesCount, "L1 Front"))
                    }
                    if (project.drawersCount > 0) {
                        list.add(CutPiece("k7", "Kitchen Drawer Fronts", "drawer", "drawer_front", 7.0, (baseRun / bays) - 0.25, cMm, project.drawersCount, "All 4 Edges"))
                        list.add(CutPiece("k8", "Kitchen Drawer Sides", "drawer", "drawer_side", 5.5, d - 3.0, 12, project.drawersCount * 2, "L1 Top"))
                        list.add(CutPiece("k9", "Kitchen Drawer Bottoms", "drawer", "drawer_bottom", d - 3.0, (baseRun / bays) - 2.0, 6, project.drawersCount, "None"))
                    }
                }
                if (project.upperCabinetsEnabled) {
                    val upD = 12.0
                    val upH = 26.0
                    val upW = baseRun * 0.85
                    val upShutters = max(1, project.upperShuttersCount)
                    list.add(CutPiece("ku1", "Upper Cabinet Sides & Partitions", "carcass", "carcass_side", upH, upD, cMm, max(2, project.partitionsCount + 1), "L1 Front"))
                    list.add(CutPiece("ku2", "Upper Top & Bottom", "carcass", "carcass_top_bottom", upW - 2 * tCarcass, upD, cMm, 2, "L1 Front"))
                    list.add(CutPiece("ku3", "Upper Wall Shutters", "shutter", "door", upH - 0.25, (upW / upShutters) - 0.125, cMm, upShutters, "All 4 Edges"))
                    if (project.upperShelvesCount > 0) {
                        list.add(CutPiece("ku4", "Upper Cabinet Shelves", "shelf", "shelf", (upW / max(1, upShutters / 2)) - tCarcass, upD - 1.0, cMm, project.upperShelvesCount, "L1 Front"))
                    }
                    list.add(CutPiece("ku5", "Upper Backing Board", "back_panel", "back_panel", upH - 0.25, upW - 0.25, 6, 1, "None"))
                }
            }
            FurnitureType.TABLE -> {
                val apronH = if (project.drawersCount > 0) 6.0 else 4.0
                val legH = h - tCarcass
                list.add(CutPiece("tb1", "Tabletop Main Slab", "carcass", "table_top", w, d, cMm, 1, "All 4 Edges"))
                list.add(CutPiece("tb2", "Table Legs / Pedestal Uprights", "carcass", "table_leg", legH, if (project.partitionsCount > 0) d - 4.0 else 3.5, cMm, max(2, 2 + project.partitionsCount), "All 4 Edges"))
                list.add(CutPiece("tb3", "Table Apron Rails", "carcass", "table_apron", w - 4.0, apronH, cMm, 2, "L1 Bottom"))
                if (project.shelvesCount > 0) {
                    list.add(CutPiece("tb4", "Under-Desk Storage Shelves", "shelf", "shelf", (w - 6.0) / max(1, project.partitionsCount + 1), d - 6.0, cMm, project.shelvesCount, "L1 Front"))
                }
                if (project.doorsCount > 0) {
                    list.add(CutPiece("tb5", "Pedestal Cabinet Doors", "shutter", "door", legH - 2.0, 15.0, cMm, project.doorsCount, "All 4 Edges"))
                }
                if (project.drawersCount > 0) {
                    list.add(CutPiece("tb6", "Desk Drawer Fronts", "drawer", "drawer_front", 5.5, (w - 6.0) / max(1, project.drawersCount), cMm, project.drawersCount, "All 4 Edges"))
                }
            }
            FurnitureType.BED -> {
                list.add(CutPiece("b1", "Headboard Main Slab", "carcass", "headboard", w, 48.0, cMm, 1, "All 4 Edges"))
                list.add(CutPiece("b2", "Bed Outer Side Rails", "carcass", "bed_rail", d, 16.0, cMm, 2, "L1+W1+W2"))
                list.add(CutPiece("b3", "Bed Footboard Panel", "carcass", "bed_rail", w, 16.0, cMm, 1, "L1+W1+W2"))
                list.add(CutPiece("b4", "Center Support Partitions", "carcass", "bed_support", d - 2 * tCarcass, 14.5, cMm, max(1, project.partitionsCount + 1), "L1 Front"))
                list.add(CutPiece("b5", "Hydraulic Mattress Boards", "shutter", "bed_support", d - 1.0, (w - 2.0) / 2, cMm, 2, "All 4 Edges"))
                if (project.shelvesCount > 0) {
                    list.add(CutPiece("b6", "Headboard Niche Shelves", "shelf", "shelf", w / 3.0, 7.0, cMm, project.shelvesCount, "L1 Front"))
                }
                if (project.drawersCount > 0) {
                    list.add(CutPiece("b7", "Under-Bed Drawer Fronts", "drawer", "drawer_front", 10.0, 26.0, cMm, project.drawersCount, "All 4 Edges"))
                }
                list.add(CutPiece("b8", "Storage Floor Base", "back_panel", "back_panel", d - 1.0, w - 1.0, 6, 1, "None"))
            }
            FurnitureType.TV_UNIT -> {
                val consoleW = w * 0.85
                val bays = max(1, project.partitionsCount + 1)
                list.add(CutPiece("t1", "Wall Paneling Backboard", "carcass", "back_panel", h, w, cMm, 1, "All 4 Edges"))
                list.add(CutPiece("t2", "Console Top & Bottom", "carcass", "carcass_top_bottom", consoleW, d, cMm, 2, "All 4 Edges"))
                list.add(CutPiece("t3", "Console Sides & Partitions", "carcass", "divider", 12.0 - 2 * tCarcass, d, cMm, bays + 1, "L1 Front"))
                if (project.doorsCount > 0) {
                    list.add(CutPiece("t4", "TV Console Doors", "shutter", "door", 11.5, consoleW / project.doorsCount, cMm, project.doorsCount, "All 4 Edges"))
                }
                if (project.drawersCount > 0) {
                    list.add(CutPiece("t5", "TV Console Drawers", "drawer", "drawer_front", 6.0, consoleW / project.drawersCount, cMm, project.drawersCount, "All 4 Edges"))
                }
                if (project.shelvesCount > 0) {
                    list.add(CutPiece("t6", "Floating Display Shelves", "shelf", "shelf", 18.0, max(7.0, d * 0.55), cMm, project.shelvesCount, "All 4 Edges"))
                }
            }
            FurnitureType.CABINET, FurnitureType.BOOKSHELF -> {
                val bays = max(1, project.partitionsCount + 1)
                val bayW = (w - (bays + 1) * tCarcass) / bays
                list.add(CutPiece("c1", "Outer Side Columns", "carcass", "carcass_side", h, d, cMm, 2, "L1 Front"))
                list.add(CutPiece("c2", "Top & Bottom Plates", "carcass", "carcass_top_bottom", w - 2 * tCarcass, d, cMm, 2, "L1 Front"))
                if (project.partitionsCount > 0) {
                    list.add(CutPiece("c3", "Vertical Partitions", "carcass", "divider", h - 2 * tCarcass, d - 0.5, cMm, project.partitionsCount, "L1 Front"))
                }
                if (project.shelvesCount > 0) {
                    list.add(CutPiece("c4", "Storage Shelves", "shelf", "shelf", bayW, d - 0.75, cMm, project.shelvesCount, "L1 Front"))
                }
                if (project.doorsCount > 0) {
                    list.add(CutPiece("c5", "Cabinet Shutters", "shutter", "door", h - 3.25, (w / project.doorsCount) - 0.125, cMm, project.doorsCount, "All 4 Edges"))
                }
                if (project.drawersCount > 0) {
                    list.add(CutPiece("c6", "Cabinet Drawers", "drawer", "drawer_front", 6.5, bayW - 0.25, cMm, project.drawersCount, "All 4 Edges"))
                }
                list.add(CutPiece("c7", "Backing Panel", "back_panel", "back_panel", h - 0.25, w - 0.25, 6, 1, "None"))
            }
        }
        return list
    }
}
`
  );

  // 11. Kotlin - MainActivity.kt (Backed by Room Database, Local File Storage, Auto-Save, Live Online/Offline Status, Optional Cloud Sync)
  zip.file(
    'app/src/main/java/com/modernfurniture/designer/MainActivity.kt',
    `package com.modernfurniture.designer

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.navigation.compose.*
import com.modernfurniture.designer.db.AppDatabase
import com.modernfurniture.designer.engine.CuttingListEngine
import com.modernfurniture.designer.model.*
import com.modernfurniture.designer.storage.LocalProjectStorage
import com.modernfurniture.designer.sync.ConnectivityObserver
import com.modernfurniture.designer.ui.screens.*
import com.modernfurniture.designer.ui.theme.ModernFurnitureTheme
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            ModernFurnitureTheme {
                MainAppScaffold()
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainAppScaffold() {
    val context = LocalContext.current
    val db = remember { AppDatabase.getInstance(context) }
    val scope = rememberCoroutineScope()
    val navController = rememberNavController()
    var currentRoute by remember { mutableStateOf("home") }
    val isOnline by ConnectivityObserver.observeIsOnline(context).collectAsState(initial = false)

    val savedProjects by db.projectDao().getAllProjects().collectAsState(initial = emptyList())
    val savedCustomers by db.customerDao().getAllCustomers().collectAsState(initial = emptyList())
    val savedEstimates by db.estimateDao().getAllEstimates().collectAsState(initial = emptyList())

    // Seed initial offline projects/customers on first launch without requiring internet or login
    LaunchedEffect(Unit) {
        if (db.projectDao().getAllProjectsSnapshot().isEmpty()) {
            val w = FurnitureProjectEntity(
                id = "wardrobe-1",
                name = "Master 3-Door Wardrobe",
                type = FurnitureType.WARDROBE,
                widthInches = 72.0,
                heightInches = 84.0,
                depthInches = 24.0,
                boardThicknessCarcass = 18,
                shelvesCount = 6,
                drawersCount = 2,
                doorsCount = 3,
                partitionsCount = 2,
                colorHex = "#D8B998",
                materialFinish = "Matte Laminate"
            )
            val k = FurnitureProjectEntity(
                id = "kitchen-1",
                name = "L-Shaped Modular Kitchen",
                type = FurnitureType.MODULAR_KITCHEN,
                widthInches = 120.0,
                heightInches = 34.0,
                depthInches = 24.0,
                boardThicknessCarcass = 18,
                kitchenLayout = KitchenLayoutType.L_SHAPED,
                wingLeftInches = 72.0,
                wingRightInches = 60.0,
                upperCabinetsEnabled = true,
                lowerCabinetsEnabled = true,
                upperShuttersCount = 6,
                upperShelvesCount = 4,
                shelvesCount = 4,
                drawersCount = 4,
                doorsCount = 5,
                partitionsCount = 4,
                colorHex = "#2E4057",
                upperColorHex = "#F1EFEA",
                materialFinish = "Acrylic Gloss"
            )
            db.projectDao().insertProjects(listOf(w, k))
            LocalProjectStorage.saveProjectJsonFile(context, w)
            LocalProjectStorage.saveProjectJsonFile(context, k)
        }
        if (db.customerDao().getAllCustomersSnapshot().isEmpty()) {
            db.customerDao().insertCustomer(
                CustomerEntity(
                    id = "cust-1",
                    name = "Rajesh Sharma",
                    phone = "+91 98201 54321",
                    whatsapp = "+919820154321",
                    siteAddress = "Villa 14, Palm Meadows",
                    city = "Bengaluru"
                )
            )
        }
    }

    var activeProjectId by remember { mutableStateOf("wardrobe-1") }
    val activeProject = savedProjects.firstOrNull { it.id == activeProjectId }
        ?: savedProjects.firstOrNull()
        ?: FurnitureProjectEntity(
            id = "wardrobe-1",
            name = "Master 3-Door Wardrobe",
            type = FurnitureType.WARDROBE,
            widthInches = 72.0,
            heightInches = 84.0,
            depthInches = 24.0
        )

    fun navigateTo(route: String) {
        currentRoute = route
        navController.navigate(route) { launchSingleTop = true }
    }

    fun upsertProjectLocally(updated: FurnitureProjectEntity) {
        val stamped = updated.copy(updatedAt = System.currentTimeMillis(), pendingCloudSync = true)
        activeProjectId = stamped.id
        scope.launch {
            db.projectDao().insertProject(stamped)
            LocalProjectStorage.saveProjectJsonFile(context, stamped)
        }
    }

    fun deleteProjectLocally(project: FurnitureProjectEntity) {
        if (savedProjects.size <= 1) return
        scope.launch {
            db.projectDao().deleteProject(project)
            LocalProjectStorage.deleteProjectJsonFile(context, project.id)
        }
    }

    val cutList = remember(activeProject) {
        CuttingListEngine.generateCuttingList(activeProject)
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Modern Furniture Designer", style = MaterialTheme.typography.titleMedium) },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.surfaceVariant
                ),
                actions = {
                    AssistChip(
                        onClick = {},
                        label = { Text(if (isOnline) "Online" else "Offline") },
                        leadingIcon = {
                            Icon(
                                imageVector = if (isOnline) Icons.Default.Wifi else Icons.Default.WifiOff,
                                contentDescription = null,
                                tint = if (isOnline) Color(0xFF10B981) else Color(0xFFF59E0B),
                                modifier = Modifier.size(16.dp)
                            )
                        },
                        modifier = Modifier.padding(end = 6.dp)
                    )
                }
            )
        },
        bottomBar = {
            NavigationBar {
                NavigationBarItem(
                    selected = currentRoute == "home",
                    onClick = { navigateTo("home") },
                    icon = { Icon(Icons.Default.Home, contentDescription = null) },
                    label = { Text("Home") }
                )
                NavigationBarItem(
                    selected = currentRoute == "designer_3d",
                    onClick = { navigateTo("designer_3d") },
                    icon = { Icon(Icons.Default.ViewInAr, contentDescription = null) },
                    label = { Text("3D") }
                )
                NavigationBarItem(
                    selected = currentRoute == "kitchen_designer",
                    onClick = { navigateTo("kitchen_designer") },
                    icon = { Icon(Icons.Default.Kitchen, contentDescription = null) },
                    label = { Text("Kitchen") }
                )
                NavigationBarItem(
                    selected = currentRoute == "cutting_list",
                    onClick = { navigateTo("cutting_list") },
                    icon = { Icon(Icons.Default.ContentCut, contentDescription = null) },
                    label = { Text("Cuts") }
                )
                NavigationBarItem(
                    selected = currentRoute == "materials",
                    onClick = { navigateTo("materials") },
                    icon = { Icon(Icons.Default.Calculate, contentDescription = null) },
                    label = { Text("Quote") }
                )
                NavigationBarItem(
                    selected = currentRoute == "customers",
                    onClick = { navigateTo("customers") },
                    icon = { Icon(Icons.Default.People, contentDescription = null) },
                    label = { Text("Clients") }
                )
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = "home",
            modifier = Modifier.padding(innerPadding)
        ) {
            composable("home") {
                HomeScreen(
                    isOnline = isOnline,
                    savedProjects = savedProjects,
                    onOpen3DFurnitureDesigner = {
                        val firstFurniture = savedProjects.firstOrNull { it.type != FurnitureType.MODULAR_KITCHEN }
                        if (firstFurniture != null) activeProjectId = firstFurniture.id
                        navigateTo("designer_3d")
                    },
                    onOpenKitchenDesigner = {
                        val firstKitchen = savedProjects.firstOrNull { it.type == FurnitureType.MODULAR_KITCHEN }
                        if (firstKitchen != null) activeProjectId = firstKitchen.id
                        navigateTo("kitchen_designer")
                    },
                    onSelectProject = { project ->
                        activeProjectId = project.id
                        navigateTo(if (project.type == FurnitureType.MODULAR_KITCHEN) "kitchen_designer" else "designer_3d")
                    },
                    onDeleteProject = { deleteProjectLocally(it) }
                )
            }
            composable("designer_3d") {
                val furnitureProject = if (activeProject.type == FurnitureType.MODULAR_KITCHEN) {
                    savedProjects.firstOrNull { it.type != FurnitureType.MODULAR_KITCHEN } ?: activeProject.copy(type = FurnitureType.WARDROBE)
                } else activeProject
                FurnitureDesigner3DScreen(
                    project = furnitureProject,
                    onAutoSaveProject = { upsertProjectLocally(it) },
                    onOpenCuttingList = { navigateTo("cutting_list") }
                )
            }
            composable("kitchen_designer") {
                val kitchenList = savedProjects.filter { it.type == FurnitureType.MODULAR_KITCHEN }
                val currentKitchen = if (activeProject.type == FurnitureType.MODULAR_KITCHEN) {
                    activeProject
                } else {
                    kitchenList.firstOrNull() ?: FurnitureProjectEntity(
                        id = "kitchen-\${System.currentTimeMillis()}",
                        name = "New Modular Kitchen",
                        type = FurnitureType.MODULAR_KITCHEN,
                        widthInches = 120.0,
                        heightInches = 34.0,
                        depthInches = 24.0,
                        kitchenLayout = KitchenLayoutType.L_SHAPED,
                        wingLeftInches = 72.0,
                        wingRightInches = 60.0
                    )
                }
                ModularKitchenDesignerScreen(
                    project = currentKitchen,
                    savedKitchens = kitchenList,
                    onSelectKitchen = { activeProjectId = it.id },
                    onAutoSaveKitchen = { upsertProjectLocally(it) },
                    onDeleteKitchen = { deleteProjectLocally(it) },
                    onOpenCuttingList = { navigateTo("cutting_list") }
                )
            }
            composable("cutting_list") { CuttingListScreen(activeProject, cutList) }
            composable("materials") {
                MaterialEstimateScreen(
                    project = activeProject,
                    cutList = cutList,
                    customers = savedCustomers,
                    savedEstimates = savedEstimates,
                    onSaveEstimate = { est -> scope.launch { db.estimateDao().insertEstimate(est) } }
                )
            }
            composable("customers") {
                CustomersScreen(
                    customers = savedCustomers,
                    onSaveCustomer = { cust -> scope.launch { db.customerDao().insertCustomer(cust) } },
                    onDeleteCustomer = { cust -> scope.launch { db.customerDao().deleteCustomer(cust) } }
                )
            }
        }
    }
}
`
  );

  // 12. Kotlin - UI Screens (100% Offline, Auto-Saving to Room, Local PDF generation, Customer CRM)
  zip.file(
    'app/src/main/java/com/modernfurniture/designer/ui/screens/FurnitureDesignerScreens.kt',
    `package com.modernfurniture.designer.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.modernfurniture.designer.model.*
import com.modernfurniture.designer.storage.LocalProjectStorage
import kotlin.math.ceil

@Composable
fun HomeScreen(
    isOnline: Boolean,
    savedProjects: List<FurnitureProjectEntity>,
    onOpen3DFurnitureDesigner: () -> Unit,
    onOpenKitchenDesigner: () -> Unit,
    onSelectProject: (FurnitureProjectEntity) -> Unit,
    onDeleteProject: (FurnitureProjectEntity) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            text = "Modern Furniture Studio",
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold
        )
        Text(
            text = if (isOnline) "Online • Auto-saving locally to Room Database & device storage" else "Offline Mode Active • All tools work locally without internet",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )

        // Two Main Launcher Buttons on Home Screen
        Button(
            onClick = onOpen3DFurnitureDesigner,
            modifier = Modifier.fillMaxWidth().height(76.dp),
            shape = RoundedCornerShape(16.dp)
        ) {
            Icon(Icons.Default.ViewInAr, contentDescription = null, modifier = Modifier.size(28.dp))
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text("3D Furniture Designer", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                Text("Wardrobe, Bed, Table, TV Unit & Cabinets • 18mm/12mm", style = MaterialTheme.typography.labelSmall)
            }
            Icon(Icons.Default.ArrowForward, contentDescription = null)
        }

        ElevatedButton(
            onClick = onOpenKitchenDesigner,
            modifier = Modifier.fillMaxWidth().height(76.dp),
            shape = RoundedCornerShape(16.dp)
        ) {
            Icon(Icons.Default.Kitchen, contentDescription = null, modifier = Modifier.size(28.dp))
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text("Modular Kitchen Designer", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                Text("L-Shaped, U-Shaped & Straight • Upper/Lower Cabinets", style = MaterialTheme.typography.labelSmall)
            }
            Icon(Icons.Default.ArrowForward, contentDescription = null)
        }

        Text(
            text = "Saved Local Projects (\${savedProjects.size})",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.SemiBold,
            modifier = Modifier.padding(top = 8.dp)
        )

        savedProjects.forEach { proj ->
            Card(
                modifier = Modifier.fillMaxWidth().clickable { onSelectProject(proj) },
                shape = RoundedCornerShape(12.dp)
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(proj.name, fontWeight = FontWeight.Bold)
                        Text(
                            "\${proj.type.label} • \${proj.widthInches.toInt()}\\" × \${proj.heightInches.toInt()}\\" × \${proj.depthInches.toInt()}\\" • \${proj.boardThicknessCarcass}mm",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    IconButton(onClick = { onSelectProject(proj) }) {
                        Icon(Icons.Default.Edit, contentDescription = "Edit")
                    }
                    if (savedProjects.size > 1) {
                        IconButton(onClick = { onDeleteProject(proj) }) {
                            Icon(Icons.Default.Delete, contentDescription = "Delete")
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun FurnitureDesigner3DScreen(
    project: FurnitureProjectEntity,
    onAutoSaveProject: (FurnitureProjectEntity) -> Unit,
    onOpenCuttingList: () -> Unit
) {
    var draft by remember(project.id) { mutableStateOf(project) }
    val swatches = listOf("#D8B998", "#8B5E3C", "#F1EFEA", "#2E4057", "#3D5A45", "#1E293B")

    fun updateDraft(next: FurnitureProjectEntity) {
        draft = next
        onAutoSaveProject(next) // Automatic local save to Room DB + local JSON file
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text("3D Furniture Designer", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text("Auto-Saved Locally", style = MaterialTheme.typography.labelSmall, color = Color(0xFF10B981))
        }

        Isometric3DBoxPreview(
            widthIn = draft.widthInches,
            heightIn = draft.heightInches,
            depthIn = draft.depthInches,
            shelves = draft.shelvesCount,
            drawers = draft.drawersCount,
            doors = draft.doorsCount,
            partitions = draft.partitionsCount,
            baseColorHex = draft.colorHex,
            isKitchen = false,
            kitchenLayout = draft.kitchenLayout,
            showUpper = false
        )

        val furnitureTypes = listOf(
            FurnitureType.WARDROBE, FurnitureType.BED, FurnitureType.TABLE,
            FurnitureType.TV_UNIT, FurnitureType.CABINET, FurnitureType.BOOKSHELF
        )
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            furnitureTypes.take(3).forEach { ft ->
                FilterChip(selected = draft.type == ft, onClick = { updateDraft(draft.copy(type = ft)) }, label = { Text(ft.label) }, modifier = Modifier.weight(1f))
            }
        }
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            furnitureTypes.drop(3).forEach { ft ->
                FilterChip(selected = draft.type == ft, onClick = { updateDraft(draft.copy(type = ft)) }, label = { Text(ft.label) }, modifier = Modifier.weight(1f))
            }
        }

        OutlinedTextField(
            value = draft.name,
            onValueChange = { updateDraft(draft.copy(name = it)) },
            label = { Text("Project Name") },
            modifier = Modifier.fillMaxWidth()
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            DimensionField("Width (in)", draft.widthInches, Modifier.weight(1f)) { updateDraft(draft.copy(widthInches = it)) }
            DimensionField("Height (in)", draft.heightInches, Modifier.weight(1f)) { updateDraft(draft.copy(heightInches = it)) }
            DimensionField("Depth (in)", draft.depthInches, Modifier.weight(1f)) { updateDraft(draft.copy(depthInches = it)) }
        }

        Text("Board Thickness", style = MaterialTheme.typography.labelLarge)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf(18, 12).forEach { mm ->
                FilterChip(
                    selected = draft.boardThicknessCarcass == mm,
                    onClick = { updateDraft(draft.copy(boardThicknessCarcass = mm)) },
                    label = { Text("\${mm}mm Board") },
                    modifier = Modifier.weight(1f)
                )
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            StepperTile("Shelves", draft.shelvesCount, Modifier.weight(1f)) { updateDraft(draft.copy(shelvesCount = it.coerceIn(0, 20))) }
            StepperTile("Drawers", draft.drawersCount, Modifier.weight(1f)) { updateDraft(draft.copy(drawersCount = it.coerceIn(0, 12))) }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            StepperTile("Doors", draft.doorsCount, Modifier.weight(1f)) { updateDraft(draft.copy(doorsCount = it.coerceIn(0, 10))) }
            StepperTile("Partitions", draft.partitionsCount, Modifier.weight(1f)) { updateDraft(draft.copy(partitionsCount = it.coerceIn(0, 8))) }
        }

        Text("Color & Finish (\${draft.materialFinish})", style = MaterialTheme.typography.labelLarge)
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            swatches.forEach { hex ->
                Box(
                    modifier = Modifier
                        .size(34.dp)
                        .clip(CircleShape)
                        .background(parseHexColor(hex))
                        .border(if (draft.colorHex == hex) 3.dp else 1.dp, Color.White, CircleShape)
                        .clickable { updateDraft(draft.copy(colorHex = hex)) }
                )
            }
        }

        Button(onClick = onOpenCuttingList, modifier = Modifier.fillMaxWidth()) {
            Text("Generate Offline Cutting List")
        }
    }
}

@Composable
fun ModularKitchenDesignerScreen(
    project: FurnitureProjectEntity,
    savedKitchens: List<FurnitureProjectEntity>,
    onSelectKitchen: (FurnitureProjectEntity) -> Unit,
    onAutoSaveKitchen: (FurnitureProjectEntity) -> Unit,
    onDeleteKitchen: (FurnitureProjectEntity) -> Unit,
    onOpenCuttingList: () -> Unit
) {
    var draft by remember(project.id) { mutableStateOf(project) }

    fun updateKitchen(next: FurnitureProjectEntity) {
        draft = next
        onAutoSaveKitchen(next)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text("Modular Kitchen Designer", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text("Offline Ready", style = MaterialTheme.typography.labelSmall, color = Color(0xFF10B981))
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = {
                val created = FurnitureProjectEntity(
                    id = "kitchen-\${System.currentTimeMillis()}",
                    name = "Kitchen #\${savedKitchens.size + 1}",
                    type = FurnitureType.MODULAR_KITCHEN,
                    widthInches = 120.0,
                    heightInches = 34.0,
                    depthInches = 24.0,
                    kitchenLayout = KitchenLayoutType.L_SHAPED,
                    wingLeftInches = 72.0,
                    wingRightInches = 60.0
                )
                draft = created
                onAutoSaveKitchen(created)
            }) { Text("+ New Kitchen") }

            if (savedKitchens.size > 1) {
                OutlinedButton(onClick = { onDeleteKitchen(draft) }) { Text("Delete") }
            }
        }

        savedKitchens.forEach { k ->
            FilterChip(
                selected = k.id == draft.id,
                onClick = { draft = k; onSelectKitchen(k) },
                label = { Text("\${k.name} (\${k.kitchenLayout.label})") }
            )
        }

        Isometric3DBoxPreview(
            widthIn = draft.widthInches,
            heightIn = draft.heightInches,
            depthIn = draft.depthInches,
            shelves = draft.shelvesCount,
            drawers = draft.drawersCount,
            doors = draft.doorsCount,
            partitions = draft.partitionsCount,
            baseColorHex = draft.colorHex,
            isKitchen = true,
            kitchenLayout = draft.kitchenLayout,
            showUpper = draft.upperCabinetsEnabled
        )

        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            KitchenLayoutType.entries.forEach { layout ->
                FilterChip(
                    selected = draft.kitchenLayout == layout,
                    onClick = { updateKitchen(draft.copy(kitchenLayout = layout)) },
                    label = { Text(layout.label) },
                    modifier = Modifier.weight(1f)
                )
            }
        }

        OutlinedTextField(
            value = draft.name,
            onValueChange = { updateKitchen(draft.copy(name = it)) },
            label = { Text("Kitchen Name") },
            modifier = Modifier.fillMaxWidth()
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            DimensionField("Main Wall (in)", draft.widthInches, Modifier.weight(1f)) { updateKitchen(draft.copy(widthInches = it)) }
            if (draft.kitchenLayout != KitchenLayoutType.STRAIGHT) {
                DimensionField("Left Wing (in)", draft.wingLeftInches, Modifier.weight(1f)) { updateKitchen(draft.copy(wingLeftInches = it)) }
            }
            if (draft.kitchenLayout == KitchenLayoutType.U_SHAPED) {
                DimensionField("Right Wing (in)", draft.wingRightInches, Modifier.weight(1f)) { updateKitchen(draft.copy(wingRightInches = it)) }
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(
                selected = draft.lowerCabinetsEnabled,
                onClick = { updateKitchen(draft.copy(lowerCabinetsEnabled = !draft.lowerCabinetsEnabled)) },
                label = { Text("Lower Cabinets") },
                modifier = Modifier.weight(1f)
            )
            FilterChip(
                selected = draft.upperCabinetsEnabled,
                onClick = { updateKitchen(draft.copy(upperCabinetsEnabled = !draft.upperCabinetsEnabled)) },
                label = { Text("Upper Cabinets") },
                modifier = Modifier.weight(1f)
            )
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            StepperTile("Lower Shutters", draft.doorsCount, Modifier.weight(1f)) { updateKitchen(draft.copy(doorsCount = it.coerceIn(0, 14))) }
            StepperTile("Drawers", draft.drawersCount, Modifier.weight(1f)) { updateKitchen(draft.copy(drawersCount = it.coerceIn(0, 12))) }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            StepperTile("Lower Shelves", draft.shelvesCount, Modifier.weight(1f)) { updateKitchen(draft.copy(shelvesCount = it.coerceIn(0, 14))) }
            StepperTile("Upper Shutters", draft.upperShuttersCount, Modifier.weight(1f)) { updateKitchen(draft.copy(upperShuttersCount = it.coerceIn(0, 14))) }
        }

        Button(onClick = onOpenCuttingList, modifier = Modifier.fillMaxWidth()) {
            Text("View Offline Cutting List")
        }
    }
}

@Composable
fun CuttingListScreen(project: FurnitureProjectEntity, cutList: List<CutPiece>) {
    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        item {
            Text(
                "Offline Cutting List — \${project.name} (\${project.boardThicknessCarcass}mm Carcass)",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
        }
        items(cutList) { piece ->
            Card(Modifier.fillMaxWidth()) {
                Row(Modifier.padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                    Column(Modifier.weight(1f)) {
                        Text(piece.name, fontWeight = FontWeight.SemiBold)
                        Text(
                            "\${piece.lengthInches.toInt()}\\" × \${piece.widthInches.toInt()}\\" • \${piece.thicknessMm}mm • \${piece.category}",
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                    Text("×\${piece.quantity}", fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                }
            }
        }
    }
}

@Composable
fun MaterialEstimateScreen(
    project: FurnitureProjectEntity,
    cutList: List<CutPiece>,
    customers: List<CustomerEntity>,
    savedEstimates: List<EstimateEntity>,
    onSaveEstimate: (EstimateEntity) -> Unit
) {
    val context = LocalContext.current
    val carcassSqFt = cutList.filter { it.thicknessMm == project.boardThicknessCarcass }
        .sumOf { (it.lengthInches * it.widthInches * it.quantity) / 144.0 }
    val sheetsNeeded = ceil((carcassSqFt * 1.15) / 32.0).toInt().coerceAtLeast(1)
    val estTotal = sheetsNeeded * 65.0 + cutList.size * 18.0
    var pdfStatus by remember { mutableStateOf<String?>(null) }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Offline Estimate & PDF Quotation — \${project.name}", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        Card(Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Primary Carcass Sheets (\${project.boardThicknessCarcass}mm, 8×4 ft): \$sheetsNeeded sheets")
                Text("Hardware & Fittings: \${project.doorsCount * 2} Hinges, \${project.drawersCount} Channels")
                Text("Estimated Total: \$\${estTotal.toInt()}", fontWeight = FontWeight.Bold)
            }
        }
        Button(
            onClick = {
                val cust = customers.firstOrNull { it.id == project.customerId } ?: customers.firstOrNull()
                val pdfFile = LocalProjectStorage.generateOfflineQuotationPdf(context, project, cutList, cust, estTotal)
                onSaveEstimate(
                    EstimateEntity(
                        id = "est-\${System.currentTimeMillis()}",
                        projectId = project.id,
                        customerId = cust?.id ?: "",
                        quotationNumber = "MFD-\${System.currentTimeMillis().toString().takeLast(5)}",
                        projectName = project.name,
                        subtotal = estTotal,
                        taxPercent = 18.0,
                        discount = 0.0,
                        totalAmount = estTotal * 1.18,
                        advancePaid = 0.0,
                        balanceDue = estTotal * 1.18,
                        pdfFilePath = pdfFile.absolutePath
                    )
                )
                pdfStatus = "Saved offline PDF & Estimate: \${pdfFile.name}"
            },
            modifier = Modifier.fillMaxWidth()
        ) {
            Icon(Icons.Default.PictureAsPdf, contentDescription = null)
            Spacer(Modifier.width(8.dp))
            Text("Generate & Save Offline PDF Quotation")
        }
        pdfStatus?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = Color(0xFF10B981)) }

        if (savedEstimates.isNotEmpty()) {
            Text("Saved Local Quotations (\${savedEstimates.size})", fontWeight = FontWeight.SemiBold)
            savedEstimates.forEach { est ->
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(12.dp)) {
                        Text("\${est.quotationNumber} • \${est.projectName}", fontWeight = FontWeight.Bold)
                        Text("Total: \$\${est.totalAmount.toInt()} • Saved locally", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    }
}

@Composable
fun CustomersScreen(
    customers: List<CustomerEntity>,
    onSaveCustomer: (CustomerEntity) -> Unit,
    onDeleteCustomer: (CustomerEntity) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var address by remember { mutableStateOf("") }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("Offline Customer Directory (\${customers.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Customer Name") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("Mobile / WhatsApp") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = address, onValueChange = { address = it }, label = { Text("Site Address") }, modifier = Modifier.fillMaxWidth())
        Button(
            onClick = {
                if (name.isNotBlank()) {
                    onSaveCustomer(
                        CustomerEntity(
                            id = "cust-\${System.currentTimeMillis()}",
                            name = name.trim(),
                            phone = phone.trim(),
                            whatsapp = phone.trim(),
                            siteAddress = address.trim(),
                            city = "Local"
                        )
                    )
                    name = ""; phone = ""; address = ""
                }
            },
            modifier = Modifier.fillMaxWidth()
        ) { Text("Save Customer Offline") }

        customers.forEach { cust ->
            Card(Modifier.fillMaxWidth()) {
                Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(cust.name, fontWeight = FontWeight.Bold)
                        Text("\${cust.phone} • \${cust.siteAddress}", style = MaterialTheme.typography.bodySmall)
                    }
                    IconButton(onClick = { onDeleteCustomer(cust) }) {
                        Icon(Icons.Default.Delete, contentDescription = "Delete Customer")
                    }
                }
            }
        }
    }
}

@Composable
private fun Isometric3DBoxPreview(
    widthIn: Double,
    heightIn: Double,
    depthIn: Double,
    shelves: Int,
    drawers: Int,
    doors: Int,
    partitions: Int,
    baseColorHex: String,
    isKitchen: Boolean,
    kitchenLayout: KitchenLayoutType,
    showUpper: Boolean
) {
    val baseColor = parseHexColor(baseColorHex)
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(210.dp)
            .clip(RoundedCornerShape(14.dp))
            .background(Color(0xFF0F172A))
            .border(1.dp, Color(0xFF334155), RoundedCornerShape(14.dp))
    ) {
        Canvas(modifier = Modifier.fillMaxSize().padding(16.dp)) {
            val scale = minOf(size.width / 160f, size.height / 110f)
            val w = (widthIn.toFloat().coerceIn(24f, 130f) * 0.72f) * scale
            val h = (heightIn.toFloat().coerceIn(18f, 96f) * 0.65f) * scale
            val d = (depthIn.toFloat().coerceIn(12f, 48f) * 0.55f) * scale

            val ox = size.width * 0.25f
            val oy = size.height * 0.85f
            val isoX = d * 0.6f
            val isoY = -d * 0.4f

            val frontPath = Path().apply {
                moveTo(ox, oy); lineTo(ox + w, oy); lineTo(ox + w, oy - h); lineTo(ox, oy - h); close()
            }
            drawPath(frontPath, color = baseColor)
            drawPath(frontPath, color = Color.White.copy(alpha = 0.7f), style = Stroke(width = 2f))

            val topPath = Path().apply {
                moveTo(ox, oy - h); lineTo(ox + w, oy - h); lineTo(ox + w + isoX, oy - h + isoY); lineTo(ox + isoX, oy - h + isoY); close()
            }
            drawPath(topPath, color = baseColor.copy(alpha = 0.8f))
            drawPath(topPath, color = Color.White.copy(alpha = 0.7f), style = Stroke(width = 2f))

            val sidePath = Path().apply {
                moveTo(ox + w, oy); lineTo(ox + w + isoX, oy + isoY); lineTo(ox + w + isoX, oy - h + isoY); lineTo(ox + w, oy - h); close()
            }
            drawPath(sidePath, color = baseColor.copy(alpha = 0.6f))
            drawPath(sidePath, color = Color.White.copy(alpha = 0.7f), style = Stroke(width = 2f))

            if (isKitchen && kitchenLayout != KitchenLayoutType.STRAIGHT) {
                drawLine(Color(0xFF38BDF8), Offset(ox, oy), Offset(ox - 24f * scale, oy + 14f * scale), strokeWidth = 4f)
                if (kitchenLayout == KitchenLayoutType.U_SHAPED) {
                    drawLine(Color(0xFF38BDF8), Offset(ox + w, oy), Offset(ox + w - 24f * scale, oy + 14f * scale), strokeWidth = 4f)
                }
            }
            if (isKitchen && showUpper) {
                val uh = h * 0.75f
                drawRect(color = Color(0xFFF1EFEA).copy(alpha = 0.85f), topLeft = Offset(ox, oy - h - uh - 18f), size = androidx.compose.ui.geometry.Size(w, uh))
            }
            for (p in 1..partitions.coerceAtMost(4)) {
                val px = ox + (w / (partitions + 1)) * p
                drawLine(Color.Black.copy(alpha = 0.45f), Offset(px, oy), Offset(px, oy - h), strokeWidth = 2f)
            }
            for (s in 1..shelves.coerceAtMost(5)) {
                val sy = oy - (h / (shelves + 1)) * s
                drawLine(Color.Black.copy(alpha = 0.35f), Offset(ox, sy), Offset(ox + w, sy), strokeWidth = 1.5f)
            }
            for (dr in 1..drawers.coerceAtMost(4)) {
                val dy = oy - dr * 14f
                if (dy > oy - h) drawLine(Color.White.copy(alpha = 0.6f), Offset(ox + 6f, dy), Offset(ox + w - 6f, dy), strokeWidth = 1.5f)
            }
        }
        Text(
            text = "\${widthIn.toInt()}\\"W × \${heightIn.toInt()}\\"H × \${depthIn.toInt()}\\"D • \$doors doors • \$drawers drawers",
            color = Color(0xFF94A3B8),
            style = MaterialTheme.typography.labelSmall,
            modifier = Modifier.align(Alignment.BottomStart).padding(10.dp)
        )
    }
}

@Composable
private fun DimensionField(label: String, value: Double, modifier: Modifier, onChange: (Double) -> Unit) {
    var text by remember(value) { mutableStateOf(value.toInt().toString()) }
    OutlinedTextField(
        value = text,
        onValueChange = {
            text = it
            it.toDoubleOrNull()?.let { num -> if (num > 0) onChange(num) }
        },
        label = { Text(label) },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
        singleLine = true,
        modifier = modifier
    )
}

@Composable
private fun StepperTile(label: String, count: Int, modifier: Modifier, onUpdate: (Int) -> Unit) {
    Card(modifier = modifier) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(label, style = MaterialTheme.typography.labelMedium)
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = { onUpdate(count - 1) }, modifier = Modifier.size(28.dp)) { Text("-", fontWeight = FontWeight.Bold) }
                Text(count.toString(), fontWeight = FontWeight.Bold, modifier = Modifier.padding(horizontal = 4.dp))
                IconButton(onClick = { onUpdate(count + 1) }, modifier = Modifier.size(28.dp)) { Text("+", fontWeight = FontWeight.Bold) }
            }
        }
    }
}

private fun parseHexColor(hex: String): Color {
    return try {
        val clean = hex.removePrefix("#")
        val value = clean.toLong(16) or 0xFF000000L
        Color(value)
    } catch (_: Exception) {
        Color(0xFFD8B998)
    }
}
`
  );

  // 13. Kotlin - UI Theme
  zip.file(
    'app/src/main/java/com/modernfurniture/designer/ui/theme/Theme.kt',
    `package com.modernfurniture.designer.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val DarkColorScheme = darkColorScheme(
    primary = Color(0xFF38BDF8),
    secondary = Color(0xFF818CF8),
    tertiary = Color(0xFFFBBF24),
    background = Color(0xFF0F172A),
    surface = Color(0xFF1E293B)
)

private val LightColorScheme = lightColorScheme(
    primary = Color(0xFF0284C7),
    secondary = Color(0xFF4F46E5),
    tertiary = Color(0xFFD97706),
    background = Color(0xFFF8FAFC),
    surface = Color(0xFFFFFFFF)
)

@Composable
fun ModernFurnitureTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme
    MaterialTheme(colorScheme = colorScheme, content = content)
}
`
  );

  // 14. README.md
  zip.file(
    'README.md',
    `# Modern Furniture Designer — Offline-First Android Studio Project

Native Android app built with **Kotlin** and **Jetpack Compose** for **Android 11 (API 30)** and above.
Application ID: \`com.modernfurniture.designer\`

## Complete Offline Architecture
- **Zero Login / Zero Internet Required**: All core design, cutting list, customer, estimate, and PDF quotation tools run 100% locally.
- **Room Database v4**: Local tables for \`furniture_projects\`, \`customers\`, \`estimates\`, and \`design_images\`.
- **Local File Storage**: Auto-saves JSON project backups (\`files/projects/\`), local design photos (\`files/design_images/\`), and offline \`PdfDocument\` quotations (\`files/exports/\`).
- **Live Online / Offline Detection**: \`ConnectivityObserver\` reflects real-time network capability in the top app bar.
- **Non-Destructive Cloud Sync**: Optional \`NonDestructiveCloudSync\` preserves all local records and never deletes local data during sync.

## Build Commands & Exact Output Paths
- Debug APK: \`./gradlew assembleDebug\` -> \`app/build/outputs/apk/debug/app-debug.apk\`
- Signed AAB: \`./gradlew bundleRelease\` -> \`app/build/outputs/bundle/release/app-release.aab\`
`
  );

  return await zip.generateAsync({ type: 'blob' });
}
