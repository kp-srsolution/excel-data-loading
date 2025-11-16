using Microsoft.AspNetCore.Mvc;
using MyFirst;
using MySql.Data.MySqlClient;
using System.Data;

namespace MyBackend.Controllers
{
    [ApiController]
    [Route("api/model/[controller]")]
    public class ModelDataController(Database database) : ControllerBase
    {
        private readonly Database _database = database;

        [HttpGet("test")]
        public IActionResult Test()
        {
            return Ok(new { message = "This is test api" });
        }

        [HttpPost("import")]
        public IActionResult Import([FromBody] List<ModelData> items)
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
                    // Parse date if string provided
                    DateTime? parsedDate = item.Date;
                    if (parsedDate == null && !string.IsNullOrEmpty(item.DateString))
                    {
                        if (DateTime.TryParseExact(item.DateString, "dd-MM-yyyy", null,
                            System.Globalization.DateTimeStyles.None, out var d))
                        {
                            parsedDate = d;
                        }
                    }

                    using var cmd = new MySqlCommand(@"
                INSERT INTO model_data (SrNo, Date, Barcode, EngineType, ModelName)
                VALUES (@SrNo, @Date, @Barcode, @EngineType, @ModelName);", conn, tx);

                    cmd.Parameters.AddWithValue("@SrNo", item.SrNo);
                    cmd.Parameters.AddWithValue("@Date", (object?)parsedDate ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@Barcode", item.Barcode ?? (object)DBNull.Value);
                    cmd.Parameters.AddWithValue("@EngineType", item.EngineType ?? (object)DBNull.Value);
                    cmd.Parameters.AddWithValue("@ModelName", item.ModelName ?? (object)DBNull.Value);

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
            var result = new List<ModelData>();

            using (var conn = _database.GetConnection())
            {
                conn.Open();
                using (var cmd = new MySqlCommand("SELECT Id, SrNo, Date, Barcode, EngineType, ModelName FROM model_data", conn))
                {
                    using (var reader = cmd.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            result.Add(new ModelData
                            {
                                Id = reader.GetInt32("Id"),
                                SrNo = reader.GetInt32("SrNo"),
                                Date = reader["Date"] != DBNull.Value ? reader.GetDateTime("Date") : (DateTime?)null,
                                Barcode = reader["Barcode"].ToString(),
                                EngineType = reader["EngineType"].ToString(),
                                ModelName = reader["ModelName"].ToString(),
                            });
                        }
                    }
                }
            }

            // Format date as dd-MM-yyyy
            var response = result.Select(r => new
            {
                srNo = r.SrNo,
                dateString = r.Date?.ToString("dd-MM-yyyy"),
                barcode = r.Barcode,
                engineType = r.EngineType,
                modelName = r.ModelName
            });

            return Ok(response);
        }

        // server -side pegination
        // 🚀 Server-side Pagination + Sorting + Filtering
        [HttpGet("paged")]
        public IActionResult GetPagedModelData(
            int page = 1,
            int pageSize = 10,
            string? sortBy = null,
            string? sortOrder = "asc",
            string? search = null,
            string? engineTypeFilter = null,
            string? modelNameFilter = null,
            string? dateFilter = null,
            string? barcodeFilter = null
        )
        {
            var result = new List<ModelData>();
            int totalRecords = 0;

            using (var conn = _database.GetConnection())
            {
                conn.Open();

                // ✅ WHERE conditions
                var whereClauses = new List<string>();
                if (!string.IsNullOrEmpty(search))
                    whereClauses.Add("(Barcode LIKE @Search OR EngineType LIKE @Search OR ModelName LIKE @Search)");

                if (!string.IsNullOrEmpty(engineTypeFilter))
                    whereClauses.Add("EngineType LIKE @EngineTypeFilter");

                if (!string.IsNullOrEmpty(modelNameFilter))
                    whereClauses.Add("ModelName LIKE @ModelNameFilter");

                if (!string.IsNullOrEmpty(barcodeFilter))
                    whereClauses.Add("barcode LIKE @BarcodeFilter");

                if (!string.IsNullOrEmpty(dateFilter))
                    whereClauses.Add("DATE_FORMAT(Date, '%d-%m-%Y') LIKE @DateFilter");

                string whereClause = whereClauses.Count > 0
                    ? "WHERE " + string.Join(" AND ", whereClauses)
                    : "";

                // ✅ Sorting (prevent SQL injection by whitelisting columns)
                var allowedSortColumns = new HashSet<string> { "SrNo", "Date", "Barcode", "EngineType", "ModelName" };
                string orderBy = allowedSortColumns.Contains(sortBy ?? "")
                    ? sortBy!
                    : "SrNo";

                string orderDirection = sortOrder?.ToLower() == "desc" ? "DESC" : "ASC";

                // ✅ Count query
                using (var countCmd = new MySqlCommand($"SELECT COUNT(*) FROM model_data {whereClause}", conn))
                {
                    if (!string.IsNullOrEmpty(search))
                        countCmd.Parameters.AddWithValue("@Search", $"%{search}%");
                    if (!string.IsNullOrEmpty(engineTypeFilter))
                        countCmd.Parameters.AddWithValue("@EngineTypeFilter", $"%{engineTypeFilter}%");
                    if (!string.IsNullOrEmpty(modelNameFilter))
                        countCmd.Parameters.AddWithValue("@ModelNameFilter", $"%{modelNameFilter}%");
                    if (!string.IsNullOrEmpty(barcodeFilter))
                        countCmd.Parameters.AddWithValue("@barcodeFilter", $"%{barcodeFilter}%");
                    if (!string.IsNullOrEmpty(dateFilter))
                        countCmd.Parameters.AddWithValue("@DateFilter", $"%{dateFilter}%");

                    totalRecords = Convert.ToInt32(countCmd.ExecuteScalar());
                }

                // ✅ Data query with pagination
                int offset = (page - 1) * pageSize;
                using (var cmd = new MySqlCommand($@"
                    SELECT Id, SrNo, Date, Barcode, EngineType, ModelName 
                    FROM model_data 
                    {whereClause}
                    ORDER BY {orderBy} {orderDirection}
                    LIMIT @PageSize OFFSET @Offset", conn))
                {
                    cmd.Parameters.AddWithValue("@PageSize", pageSize);
                    cmd.Parameters.AddWithValue("@Offset", offset);

                    if (!string.IsNullOrEmpty(search))
                        cmd.Parameters.AddWithValue("@Search", $"%{search}%");
                    if (!string.IsNullOrEmpty(engineTypeFilter))
                        cmd.Parameters.AddWithValue("@EngineTypeFilter", $"%{engineTypeFilter}%");
                    if (!string.IsNullOrEmpty(modelNameFilter))
                        cmd.Parameters.AddWithValue("@ModelNameFilter", $"%{modelNameFilter}%");
                    if (!string.IsNullOrEmpty(barcodeFilter))
                        cmd.Parameters.AddWithValue("@barcodeFilter", $"%{barcodeFilter}%");
                    if (!string.IsNullOrEmpty(dateFilter))
                        cmd.Parameters.AddWithValue("@DateFilter", $"%{dateFilter}%");

                    using (var reader = cmd.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            result.Add(new ModelData
                            {
                                Id = reader.GetInt32("Id"),
                                SrNo = reader.GetInt32("SrNo"),
                                Date = reader["Date"] != DBNull.Value ? reader.GetDateTime("Date") : (DateTime?)null,
                                Barcode = reader["Barcode"].ToString(),
                                EngineType = reader["EngineType"].ToString(),
                                ModelName = reader["ModelName"].ToString(),
                            });
                        }
                    }
                }
            }

            // ✅ Response with formatted date
            var response = new
            {
                data = result.Select(r => new
                {
                    Id = r.Id,
                    srNo = r.SrNo,
                    dateString = r.Date?.ToString("dd-MM-yyyy"),
                    barcode = r.Barcode,
                    engineType = r.EngineType,
                    modelName = r.ModelName
                }),
                totalRecords
            };

            return Ok(response);
        }

        [HttpDelete("{id}")]
        public IActionResult DeleteModelData(int id)
        {
            if (id <= 0)
            {
                return BadRequest(new { message = "Invalid option ID" });
            }
            try
            {
                int rowsAffected;
                using (var connection = _database.GetConnection())
                {
                    connection.Open();

                    var sql = "DELETE FROM model_data WHERE id = @id";

                    using (var cmd = new MySqlCommand(sql, connection))
                    {
                        cmd.Parameters.AddWithValue("@id", id);
                        rowsAffected = cmd.ExecuteNonQuery();
                    }
                }

                if (rowsAffected > 0)
                {
                    return Ok(new { message = "Model deleted successfully", modelId = id });
                }
                else
                {
                    return NotFound(new { message = "Model not found" });
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine(ex);
                return StatusCode(500, new { message = "Server error", error = ex.Message });
            }
        }

        [HttpPut("edit/{id}")]
        public IActionResult EditModelData(int id, [FromBody] ModelData updatedModel)
        {
            if (id <= 0)
                return BadRequest(new { message = "Invalid ID" });

            if (updatedModel == null)
                return BadRequest(new { message = "Invalid payload" });

            using var conn = _database.GetConnection();
            conn.Open();

            try
            {
                // Parse Date
                DateTime? parsedDate = updatedModel.Date;
                if (parsedDate == null && !string.IsNullOrEmpty(updatedModel.DateString))
                {
                    if (DateTime.TryParseExact(updatedModel.DateString, "dd-MM-yyyy", null,
                        System.Globalization.DateTimeStyles.None, out var d))
                    {
                        parsedDate = d;
                    }
                }

                using var cmd = new MySqlCommand(@"
            UPDATE model_data
            SET SrNo = @SrNo,
                Date = @Date,
                Barcode = @Barcode,
                EngineType = @EngineType,
                ModelName = @ModelName
            WHERE Id = @Id", conn);

                cmd.Parameters.AddWithValue("@Id", id);
                cmd.Parameters.AddWithValue("@SrNo", updatedModel.SrNo);
                cmd.Parameters.AddWithValue("@Date", (object?)parsedDate ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@Barcode", updatedModel.Barcode ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("@EngineType", updatedModel.EngineType ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("@ModelName", updatedModel.ModelName ?? (object)DBNull.Value);

                int rowsAffected = cmd.ExecuteNonQuery();

                if (rowsAffected > 0)
                {
                    return Ok(new { message = "Model updated successfully", modelId = id });
                }
                else
                {
                    return NotFound(new { message = "Model not found" });
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error updating data", error = ex.Message });
            }
        }


    }
}

// DTO / Entity
public class ModelData
{
    public int Id { get; set; }
    public int SrNo { get; set; }
    public string? DateString { get; set; }   // <-- from Excel/React as dd-MM-yyyy
    public DateTime? Date;
    public string? Barcode { get; set; }
    public string? EngineType { get; set; }
    public string? ModelName { get; set; }
}