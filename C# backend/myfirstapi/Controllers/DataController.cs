using Microsoft.AspNetCore.Mvc;
using MyFirst;
using MySql.Data.MySqlClient;
using System.Data;

namespace MyBackend.Controllers
{
    [ApiController]
    [Route("api/model/[controller]")]
    public class DataController(Database database) : ControllerBase
    {
        private readonly Database _database = database;

        [HttpGet("test")]
        public IActionResult Test()
        {
            return Ok(new { message = "This is test api" });
        }

        [HttpPost("import")]
        public IActionResult Import([FromBody] List<Data> items)
        {
            if (items == null || items.Count == 0)
                return BadRequest(new { message = "No data received" });

            using var conn = _database.GetConnection();
            conn.Open();

            using var tx = conn.BeginTransaction();
            try
            {
                foreach (var item in items)
                {
                    using var cmd = new MySqlCommand(@"INSERT INTO data (SrNo) VALUES (@SrNo);", conn, tx);

                    cmd.Parameters.AddWithValue("@SrNo", item.SrNo);

                    cmd.ExecuteNonQuery();
                }

                tx.Commit();
                return Ok(new { inserted = items.Count });
            }
            catch (Exception ex)
            {
                tx.Rollback();
                return StatusCode(500, new { message = "Error inserting data", error = ex.Message });
            }
        }


        // GET: api/model/modeldata/all
        [HttpGet("all")]
        public IActionResult GetAllModelData()
        {
            var result = new List<Data>();

            using (var conn = _database.GetConnection())
            {
                conn.Open();
                using (var cmd = new MySqlCommand("SELECT Id, SrNo FROM data", conn))
                {
                    using (var reader = cmd.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            result.Add(new Data
                            {
                                Id = reader.GetInt32("Id"),
                                SrNo = reader["SrNo"].ToString(),
                            });
                        }
                    }
                }
            }

            // Format date as dd-MM-yyyy
            var response = result.Select(r => new
            {
                id = r.Id,
                srNo = r.SrNo,
            });

            return Ok(response);
        }

        [HttpPost("data")]
        public IActionResult GetDataById([FromBody] RequestData request)
        {
            // Validate request
            if (request?.SrNoArray == null || request.SrNoArray.Count == 0)
                return BadRequest(new { message = "Invalid request: SrNoArray is required" });

            try
            {
                var ids = new List<int>();

                using var conn = _database.GetConnection();
                conn.Open();

                // Build parameterized query for matching SrNos
                var parameterPlaceholders = string.Join(",", request.SrNoArray.Select((_, i) => $"@srno{i}"));
                var query = $"SELECT Id FROM data WHERE SrNo IN ({parameterPlaceholders})";

                using (var cmd = new MySqlCommand(query, conn))
                {
                    // Add parameters safely
                    for (int i = 0; i < request.SrNoArray.Count; i++)
                        cmd.Parameters.AddWithValue($"@srno{i}", request.SrNoArray[i]);

                    using (var reader = cmd.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            ids.Add(reader.GetInt32("Id"));
                        }
                    }
                }

                return Ok(new ResponseData
                {
                    Ids = ids,
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error in GetDataById: {ex}");
                return StatusCode(500, new
                {
                    message = "Server error occurred while fetching IDs.",
                    error = ex.Message
                });
            }
        }

        [HttpDelete("delete-all")]
        public IActionResult DeleteAll()
        {
            try
            {
                using var conn = _database.GetConnection();
                conn.Open();

                using var tx = conn.BeginTransaction();
                try
                {
                    // Delete all rows from the table
                    using (var cmd = new MySqlCommand("DELETE FROM data", conn, tx))
                    {
                        int rowsAffected = cmd.ExecuteNonQuery();
                        tx.Commit();

                        return Ok(new { message = "All records deleted successfully", deletedRows = rowsAffected });
                    }
                }
                catch (Exception ex)
                {
                    tx.Rollback();
                    return StatusCode(500, new
                    {
                        message = "Error while deleting records",
                        error = ex.Message
                    });
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, new
                {
                    message = "Database connection error",
                    error = ex.Message
                });
            }
        }



    }
}

// DTO / Entity
public class Data
{
    public int? Id { get; set; }
    public string? SrNo { get; set; }
}

public class RequestData
{
    public List<string> SrNoArray { get; set; } = new();
}

public class ResponseData
{
    public List<int> Ids { get; set; } = new();
}