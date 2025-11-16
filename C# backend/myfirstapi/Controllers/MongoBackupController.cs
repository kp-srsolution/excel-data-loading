using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Driver;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Threading.Tasks;

namespace MyBackend.Controllers
{
    [Route("api[controller]")]
    [ApiController]
    public class MongoBackupController : ControllerBase
    {
        private readonly IMongoCollection<MongoModelData> _collection;

        // Constructor for MongoDB Cloud
        public MongoBackupController()
        {
            // Your MongoDB Atlas URI (replace <username>, <password>, <dbname>)
            string connectionString = "mongodb+srv://admin:admin@studentapplication.8rgfuwn.mongodb.net";

            // Database name (change "excel_backup" to your desired db name)
            string databaseName = "excel_backup";

            // MongoDB Client initialization
            var client = new MongoClient(connectionString);
            var database = client.GetDatabase(databaseName);

            // Collection name (can change as needed)
            _collection = database.GetCollection<MongoModelData>("ModelDataBackup");
        }

        // POST api/modeldata/backup
        [HttpPost("backup")]
        public async Task<IActionResult> BackupModelData([FromBody] List<MongoModelData> modelDataList)
        {
            if (modelDataList == null || modelDataList.Count == 0)
                return BadRequest(new { message = "No data provided for backup." });

            try
            {
                // Parse date strings
                foreach (var data in modelDataList)
                {
                    if (!string.IsNullOrWhiteSpace(data.DateString))
                    {
                        if (DateTime.TryParseExact(
                                data.DateString,
                                "dd-MM-yyyy",
                                CultureInfo.InvariantCulture,
                                DateTimeStyles.None,
                                out DateTime parsedDate))
                        {
                            data.Date = parsedDate;
                        }
                    }
                }

                await _collection.InsertManyAsync(modelDataList);
                return Ok(new { message = $"{modelDataList.Count} records stored in MongoDB Atlas successfully." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Server error during backup.", error = ex.Message });
            }
        }

        // GET api/modeldata
        [HttpGet]
        public async Task<IActionResult> GetAllModelData()
        {
            try
            {
                var allData = await _collection.Find(new BsonDocument()).ToListAsync();
                return Ok(allData);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error retrieving data.", error = ex.Message });
            }
        }

    }

    // MongoDB Model Class
    public class MongoModelData
    {
        [BsonId]
        public ObjectId Id { get; set; }

        public int SrNo { get; set; }

        public string? DateString { get; set; } // Raw date (from Excel as dd-MM-yyyy)

        public DateTime? Date { get; set; }     // Parsed date

        public string? Barcode { get; set; }

        public string? EngineType { get; set; }

        public string? ModelName { get; set; }
    }
}
