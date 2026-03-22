package com.trackstop

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase

@Entity(tableName = "trackers")
data class TrackerEntity(
  @PrimaryKey val domain: String,
  val category: String,
  val owner: String,
  val description: String,
)

@Dao
interface TrackerDao {
  @Query("SELECT * FROM trackers WHERE domain = :domain LIMIT 1")
  suspend fun findExact(domain: String): TrackerEntity?

  @Query("SELECT * FROM trackers WHERE :domain LIKE '%' || domain LIMIT 1")
  suspend fun findByParent(domain: String): TrackerEntity?

  @Query("SELECT COUNT(*) FROM trackers")
  suspend fun count(): Int
}

@Database(entities = [TrackerEntity::class], version = 1, exportSchema = false)
abstract class TrackerDatabase : RoomDatabase() {
  abstract fun trackerDao(): TrackerDao

  companion object {
    @Volatile
    private var INSTANCE: TrackerDatabase? = null

    fun get(context: Context): TrackerDatabase {
      return INSTANCE ?: synchronized(this) {
        INSTANCE ?: buildDatabase(context.applicationContext).also { INSTANCE = it }
      }
    }

    private fun buildDatabase(context: Context): TrackerDatabase {
      val dbFile = context.getDatabasePath("trackers.db")
      if (!dbFile.exists()) {
        dbFile.parentFile?.mkdirs()
        context.assets.open("trackers.db").use { input ->
          dbFile.outputStream().use { output ->
            input.copyTo(output)
          }
        }
      }

      return Room.databaseBuilder(
        context,
        TrackerDatabase::class.java,
        "trackers.db",
      )
        .createFromAsset("trackers.db")
        .fallbackToDestructiveMigration()
        .build()
    }
  }
}
