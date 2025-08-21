using Microsoft.AspNetCore.Mvc;
using MyFirst;
using MySql.Data.MySqlClient;
using System.Data;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using BCrypt.Net;

namespace MyBackend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UsersController(Database database) : ControllerBase
    {
        private readonly Database _database = database;
        private readonly string jwtSecret = "this_is_a_super_secret_key_12345";

        [HttpGet("test")]
        public IActionResult Test()
        {
            return Ok(new { message = "This is test api" });
        }

        [HttpGet("getallusers")]
        public IActionResult GetAllUsers()
        {
            try
            {
                using var conn = _database.GetConnection();
                conn.Open();

                var cmd = new MySqlCommand("SELECT * FROM users", conn);
                var reader = cmd.ExecuteReader();

                var users = new List<object>();

                while (reader.Read())
                {
                    users.Add(new
                    {
                        Id = reader["id"],
                        FirstName = reader["firstname"],
                        LastName = reader["lastname"],
                        Email = reader["email"],
                        Type = reader["type"]
                    });
                }

                return Ok(users);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] UserRegisterRequest request)
        {
            if (string.IsNullOrEmpty(request.FirstName) ||
                string.IsNullOrEmpty(request.LastName) ||
                string.IsNullOrEmpty(request.Email) ||
                string.IsNullOrEmpty(request.Password) ||
                request.Type <= 0)
            {
                return BadRequest(new { message = "All fields are required" });
            }

            try
            {
                // Hash password
                string hashedPassword = BCrypt.Net.BCrypt.HashPassword(request.Password);

                using (var conn = _database.GetConnection())
                {
                    await conn.OpenAsync();
                    string sql = @"INSERT INTO users (firstname, lastname, email, password, type) 
                               VALUES (@FirstName, @LastName, @Email, @Password, @Type)";
                    using (var cmd = new MySqlCommand(sql, conn))
                    {
                        cmd.Parameters.AddWithValue("@FirstName", request.FirstName);
                        cmd.Parameters.AddWithValue("@LastName", request.LastName);
                        cmd.Parameters.AddWithValue("@Email", request.Email);
                        cmd.Parameters.AddWithValue("@Password", hashedPassword);
                        cmd.Parameters.AddWithValue("@Type", request.Type);

                        int rows = await cmd.ExecuteNonQueryAsync();
                        long insertedId = cmd.LastInsertedId;

                        if (rows > 0)
                        {
                            return Ok(new { message = "User registered successfully", userId = insertedId });
                        }
                        else
                        {
                            return StatusCode(500, new { message = "Error registering user" });
                        }
                    }
                }
            }
            catch (System.Exception ex)
            {
                return StatusCode(500, new { message = "Server error", error = ex.Message });
            }
        }

        // LOGIN API
        [HttpPost("login")]
        public IActionResult Login([FromBody] LoginRequest request)
        {
            if (string.IsNullOrEmpty(request.Email) || string.IsNullOrEmpty(request.Password))
                return BadRequest(new { message = "Email, password and type are required" });

            using var conn = _database.GetConnection();
            conn.Open();

            var cmd = new MySqlCommand("SELECT * FROM users WHERE email = @Email", conn);
            cmd.Parameters.AddWithValue("@Email", request.Email);

            using var reader = cmd.ExecuteReader();
            if (!reader.Read()) return Unauthorized(new { message = "Invalid email or password" });

            var hashedPassword = reader["password"].ToString();
            if (!BCrypt.Net.BCrypt.Verify(request.Password, hashedPassword))
                return Unauthorized(new { message = "Invalid email or password" });

#pragma warning disable CS8604 // Possible null reference argument.
            var token = GenerateJwtToken(reader["id"].ToString(), request.Email);
#pragma warning restore CS8604 // Possible null reference argument.

            return Ok(new
            {
                message = "Login successful",
                token,
                user = new
                {
                    id = reader["id"],
                    firstname = reader["firstname"],
                    lastname = reader["lastname"],
                    email = reader["email"]
                }
            });
        }

        // VERIFY TOKEN API
        [HttpGet("verify")]
        public IActionResult VerifyToken()
        {
            var authHeader = Request.Headers["Authorization"].ToString();
            if (string.IsNullOrEmpty(authHeader)) return Unauthorized(new { message = "No token provided" });

            var token = authHeader.Split(" ")[1];

            if (string.IsNullOrEmpty(token))
                return Unauthorized(new { message = "No token provided" });

            if (token.StartsWith("Bearer "))
                token = token.Substring(7);

            var tokenHandler = new JwtSecurityTokenHandler();

            try
            {
                tokenHandler.ValidateToken(token, new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
                    ValidateIssuer = false,
                    ValidateAudience = false,
                    ClockSkew = TimeSpan.FromMinutes(1) //  small buffer
                }, out SecurityToken validatedToken);

                var jwtToken = (JwtSecurityToken)validatedToken;
                return Ok(new { message = "Token is valid", user = jwtToken.Payload });
            }
            catch (SecurityTokenExpiredException)
            {
                return Unauthorized(new { message = "Token expired" });
            }
            catch
            {
                return StatusCode(402, new { message = "Invalid or expired token" });
            }
        }

        // GET ALL USERS (with optional type filter)
        [HttpGet("all")]
        public IActionResult GetAllUsers([FromQuery] string type = "all")
        {
            var users = new List<object>();

            using var conn = _database.GetConnection();
            conn.Open();

            var sql = "SELECT id, firstname, lastname, email, type FROM users";
            if (type != "all")
                sql += " WHERE type = @Type";

            var cmd = new MySqlCommand(sql, conn);
            if (type != "all")
                cmd.Parameters.AddWithValue("@Type", type);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                users.Add(new
                {
                    id = reader["id"],
                    firstname = reader["firstname"],
                    lastname = reader["lastname"],
                    email = reader["email"],
                    type = reader["type"]
                });
            }
            return Ok(users);
        }

        // GET USERS WITH PAGINATION & ROLE FILTER
        [HttpGet]
        public IActionResult GetUsers([FromQuery] string type = "all", [FromQuery] int page = 1, [FromQuery] int limit = 10)
        {
            var users = new List<object>();
            var offset = (page - 1) * limit;

            using var conn = _database.GetConnection();
            conn.Open();

            var sql = "SELECT * FROM users";
            if (type != "all")
                sql += " WHERE type = @Type";
            sql += " LIMIT @Limit OFFSET @Offset";

            var cmd = new MySqlCommand(sql, conn);
            if (type != "all")
                cmd.Parameters.AddWithValue("@Type", type);
            cmd.Parameters.AddWithValue("@Limit", limit);
            cmd.Parameters.AddWithValue("@Offset", offset);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                users.Add(new
                {
                    id = reader["id"],
                    firstname = reader["firstname"],
                    lastname = reader["lastname"],
                    email = reader["email"],
                    type = reader["type"]
                });
            }

            reader.Close();

            // Total count
            var countSql = "SELECT COUNT(*) AS total FROM users";
            if (type != "all")
                countSql += " WHERE type = @Type";

            var countCmd = new MySqlCommand(countSql, conn);
            if (type != "all")
                countCmd.Parameters.AddWithValue("@Type", type);

            var total = Convert.ToInt32(countCmd.ExecuteScalar());
            var totalPages = (int)Math.Ceiling((double)total / limit);

            return Ok(new { page, limit, total, totalPages, data = users });
        }

        [HttpPost("delete")]
        public IActionResult DeleteUsers([FromBody] DeleteRequest request)
        {
            if (request.Ids == null || request.Ids.Count == 0)
            {
                return BadRequest(new { message = "No IDs provided" });
            }

            try
            {
                using (var connection = _database.GetConnection())
                {
                    connection.Open();

                    // Create placeholders like @p0, @p1, @p2...
                    var placeholders = request.Ids.Select((id, index) => $"@p{index}");
                    var sql = $"DELETE FROM users WHERE id IN ({string.Join(",", placeholders)})";

                    using (var cmd = new MySqlCommand(sql, connection))
                    {
                        for (int i = 0; i < request.Ids.Count; i++)
                        {
                            cmd.Parameters.AddWithValue($"@p{i}", request.Ids[i]);
                        }

                        cmd.ExecuteNonQuery();
                    }
                }

                return Ok(new { message = "Users deleted successfully" });
            }
            catch (Exception ex)
            {
                Console.WriteLine(ex);
                return StatusCode(500, new { message = "Server error" });
            }
        }

        [HttpPost("module")]
        public IActionResult CreateModule([FromBody] ModuleRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Name) || request.UserId <= 0)
            {
                return BadRequest(new { message = "No IDs provided" });
            }

            try
            {
                using (var connection = _database.GetConnection())
                {
                    connection.Open();
                    var sql = "INSERT INTO modules (name, userId) VALUES (@name, @userId)";

                    using (var cmd = new MySqlCommand(sql, connection))
                    {
                        cmd.Parameters.AddWithValue("@name", request.Name);
                        cmd.Parameters.AddWithValue("@userId", request.UserId);
                        cmd.ExecuteNonQuery();
                    }
                }
                return Ok(new { message = "Module created successfully" });
            }
            catch (Exception ex)
            {
                Console.WriteLine(ex);
                return StatusCode(500, new { message = "Server error" });
            }
        }

        // POST /api/parameter
        [HttpPost("parameter")]
        public IActionResult CreateParameter([FromBody] ParameterRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Name) ||
                string.IsNullOrWhiteSpace(request.SelectedOption) ||
                string.IsNullOrWhiteSpace(request.OptionName) ||
                string.IsNullOrWhiteSpace(request.Value) ||
                request.ModuleId <= 0)
            {
                return BadRequest(new { message = "No IDs provided" });
            }

            try
            {
                long insertedId;
                using (var connection = _database.GetConnection())
                {
                    connection.Open();

                    var sql = "INSERT INTO parameters (name, selectedOption, optionName, value, moduleId) " +
                              "VALUES (@name, @selectedOption, @optionName, @value, @moduleId)";

                    using (var cmd = new MySqlCommand(sql, connection))
                    {
                        cmd.Parameters.AddWithValue("@name", request.Name);
                        cmd.Parameters.AddWithValue("@selectedOption", request.SelectedOption);
                        cmd.Parameters.AddWithValue("@optionName", request.OptionName);
                        cmd.Parameters.AddWithValue("@value", request.Value);
                        cmd.Parameters.AddWithValue("@moduleId", request.ModuleId);
                        cmd.ExecuteNonQuery(); // ✅ use sync version
                        insertedId = cmd.LastInsertedId; // ✅ will now have correct value
                    }
                }
                return Ok(new { message = "Parameter created successfully", parameterId = insertedId });
            }
            catch (Exception ex)
            {
                Console.WriteLine(ex);
                return StatusCode(500, new { message = "Server error" });
            }
        }

        // GET /api/module/{userId}
        [HttpGet("module/{userId}")]
        public IActionResult GetModules(int userId)
        {
            if (userId <= 0)
            {
                return BadRequest(new { message = "No ID provided" });
            }

            var modules = new List<ModuleResponse>();

            try
            {
                using (var connection = _database.GetConnection())
                {
                    connection.Open();
                    var sql = "SELECT * FROM modules WHERE userId = @userId";

                    using (var cmd = new MySqlCommand(sql, connection))
                    {
                        cmd.Parameters.AddWithValue("@userId", userId);
                        using (var reader = cmd.ExecuteReader())
                        {
                            while (reader.Read())
                            {
#pragma warning disable CS8601 // Possible null reference assignment.
                                modules.Add(new ModuleResponse
                                {
                                    Id = Convert.ToInt32(reader["id"]),
                                    Name = reader["name"].ToString(),
                                    UserId = Convert.ToInt32(reader["userId"])
                                });
#pragma warning restore CS8601 // Possible null reference assignment.
                            }
                        }
                    }
                }
                return Ok(modules);
            }
            catch (Exception ex)
            {
                Console.WriteLine(ex);
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // GET /api/parameter/{moduleId}
        [HttpGet("parameter/{moduleId}")]
        public IActionResult GetParameters(int moduleId)
        {
            if (moduleId <= 0)
            {
                return BadRequest(new { message = "No ID provided" });
            }

            var parameters = new List<ParameterResponse>();

            try
            {
                using (var connection = _database.GetConnection())
                {
                    connection.Open();
                    var sql = "SELECT * FROM parameters WHERE moduleId = @moduleId";

                    using (var cmd = new MySqlCommand(sql, connection))
                    {
                        cmd.Parameters.AddWithValue("@moduleId", moduleId);
                        using (var reader = cmd.ExecuteReader())
                        {
                            while (reader.Read())
                            {
#pragma warning disable CS8601 // Possible null reference assignment.
                                parameters.Add(new ParameterResponse
                                {
                                    Id = Convert.ToInt32(reader["id"]),
                                    Name = reader["name"].ToString(),
                                    SelectedOption = reader["selectedOption"].ToString(),
                                    OptionName = reader["optionName"].ToString(),
                                    Value = reader["value"].ToString(),
                                    ModuleId = Convert.ToInt32(reader["moduleId"])
                                });
#pragma warning restore CS8601 // Possible null reference assignment.
                            }
                        }
                    }
                }
                return Ok(parameters);
            }
            catch (Exception ex)
            {
                Console.WriteLine(ex);
                return StatusCode(500, new { error = ex.Message });
            }
        }

        [HttpGet("option/{parameterId}")]
        public IActionResult GetOptions(int parameterId)
        {
            if (parameterId <= 0)
            {
                return BadRequest(new { message = "No ID provided" });
            }

            var options = new List<OptionResponse>();

            try
            {
                using (var connection = _database.GetConnection())
                {
                    connection.Open();
                    var sql = "SELECT * FROM options WHERE parameterId = @parameterId";
                    using (var cmd = new MySqlCommand(sql, connection))
                    {
                        cmd.Parameters.AddWithValue("@parameterId", parameterId);
                        using (var reader = cmd.ExecuteReader())
                        {
                            while (reader.Read())
                            {
#pragma warning disable CS8601 // Possible null reference assignment.
                                options.Add(new OptionResponse
                                {
                                    Id = Convert.ToInt32(reader["id"]),
                                    Name = reader["name"].ToString(),
                                    Value = reader["value"].ToString(),
                                    ParameterId = Convert.ToInt32(reader["parameterId"])
                                });
#pragma warning restore CS8601 // Possible null reference assignment.
                            }
                        }
                    }
                }
                return Ok(options);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        [HttpPost("option")]
        public IActionResult AddOption([FromBody] OptionRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.Value) || request.ParameterId <= 0)
            {
                return BadRequest(new { message = "Invalid input" });
            }

            try
            {
                using (var connection = _database.GetConnection())
                {
                    connection.Open();
                    var sql = "INSERT INTO options (name, value, parameterId) VALUES (@name, @value, @parameterId)";
                    using (var cmd = new MySqlCommand(sql, connection))
                    {
                        cmd.Parameters.AddWithValue("@name", request.Name);
                        cmd.Parameters.AddWithValue("@value", request.Value);
                        cmd.Parameters.AddWithValue("@parameterId", request.ParameterId);

                        var rowsAffected = cmd.ExecuteNonQuery();
                        if (rowsAffected > 0)
                        {
                            return Ok(new { message = "Option added successfully" });
                        }
                        else
                        {
                            return StatusCode(500, new { message = "Failed to insert option" });
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        [HttpPut("parameter/{id}")]
        public IActionResult UpdateParameter(int id, [FromBody] ParameterUpdateRequest request)
        {
            if (request == null) return BadRequest("Invalid request");

            using (var conn = _database.GetConnection())
            {
                conn.Open();
                // Update parameter name
                var paramSql = "UPDATE parameters SET name=@name WHERE id=@id";
                using (var cmd = new MySqlCommand(paramSql, conn))
                {
                    cmd.Parameters.AddWithValue("@id", id);
                    cmd.Parameters.AddWithValue("@name", request.Name);
                    cmd.ExecuteNonQuery();
                }

                // Update or insert options
                foreach (var opt in request.Options)
                {
                    if (opt.Id > 0)
                    {
                        // update existing
                        var updateSql = "UPDATE options SET name=@name, value=@value WHERE id=@id AND parameterId=@paramId";
                        using (var cmd = new MySqlCommand(updateSql, conn))
                        {
                            cmd.Parameters.AddWithValue("@id", opt.Id);
                            cmd.Parameters.AddWithValue("@paramId", id);
                            cmd.Parameters.AddWithValue("@name", opt.Name);
                            cmd.Parameters.AddWithValue("@value", opt.Value);
                            cmd.ExecuteNonQuery();
                        }
                    }
                    else
                    {
                        // insert new
                        var insertSql = "INSERT INTO options (parameterId, name, value) VALUES (@paramId, @name, @value)";
                        using (var cmd = new MySqlCommand(insertSql, conn))
                        {
                            cmd.Parameters.AddWithValue("@paramId", id);
                            cmd.Parameters.AddWithValue("@name", opt.Name);
                            cmd.Parameters.AddWithValue("@value", opt.Value);
                            cmd.ExecuteNonQuery();
                        }
                    }
                }
            }
            return Ok(new { message = "Parameter updated successfully" });
        }

        [HttpPut("module/{id}")]
        public IActionResult UpdateModule(int id, [FromBody] ModuleUpdateRequest request)
        {
            if (request == null) return BadRequest("Invalid request");

            using (var conn = _database.GetConnection())
            {
                conn.Open();
                // Update parameter name
                var paramSql = "UPDATE modules SET name=@name WHERE id=@id";
                using (var cmd = new MySqlCommand(paramSql, conn))
                {
                    cmd.Parameters.AddWithValue("@id", id);
                    cmd.Parameters.AddWithValue("@name", request.Name);
                    cmd.ExecuteNonQuery();
                }
            }
            return Ok(new { message = "Module updated successfully" });
        }

        [HttpPut("parameter/{parameterId}/selectedOption")]
        public IActionResult UpdateSelectedOption(int parameterId, [FromBody] UpdateSelectedOptionRequest request)
        {
            if (parameterId <= 0 || request == null || request.SelectedOption <= 0)
            {
                return BadRequest(new { message = "Invalid input" });
            }

            try
            {
                using (var connection = _database.GetConnection())
                {
                    connection.Open();
                    var sql = "UPDATE parameters SET selectedOption = @selectedOption WHERE id = @parameterId";
                    using (var cmd = new MySqlCommand(sql, connection))
                    {
                        cmd.Parameters.AddWithValue("@selectedOption", request.SelectedOption);
                        cmd.Parameters.AddWithValue("@parameterId", parameterId);

                        var rowsAffected = cmd.ExecuteNonQuery();
                        if (rowsAffected > 0)
                        {
                            return Ok(new { message = "Selected option updated successfully" });
                        }
                        else
                        {
                            return NotFound(new { message = "Parameter not found" });
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // delete option
        [HttpDelete("option/{id}")]
        public IActionResult DeleteOption(int id)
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

                    var sql = "DELETE FROM options WHERE id = @id";

                    using (var cmd = new MySqlCommand(sql, connection))
                    {
                        cmd.Parameters.AddWithValue("@id", id);
                        rowsAffected = cmd.ExecuteNonQuery();
                    }
                }

                if (rowsAffected > 0)
                {
                    return Ok(new { message = "Option deleted successfully", optionId = id });
                }
                else
                {
                    return NotFound(new { message = "Option not found" });
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine(ex);
                return StatusCode(500, new { message = "Server error", error = ex.Message });
            }
        }


        // Delete Parameter (and related options)
        [HttpDelete("parameter/{id}")]
        public IActionResult DeleteParameter(int id)
        {
            if (id <= 0)
            {
                return BadRequest(new { message = "Invalid parameter ID" });
            }

            try
            {
                int rowsAffected;
                using (var connection = _database.GetConnection())
                {
                    connection.Open();

                    using (var transaction = connection.BeginTransaction())
                    {
                        try
                        {
                            // First delete all related options
                            var deleteOptionsSql = "DELETE FROM options WHERE parameterId = @parameterId";
                            using (var cmd = new MySqlCommand(deleteOptionsSql, connection, transaction))
                            {
                                cmd.Parameters.AddWithValue("@parameterId", id);
                                cmd.ExecuteNonQuery();
                            }

                            // Then delete the parameter itself
                            var deleteParameterSql = "DELETE FROM parameters WHERE id = @id";
                            using (var cmd = new MySqlCommand(deleteParameterSql, connection, transaction))
                            {
                                cmd.Parameters.AddWithValue("@id", id);
                                rowsAffected = cmd.ExecuteNonQuery();
                            }

                            transaction.Commit();
                        }
                        catch (Exception ex)
                        {
                            transaction.Rollback();
                            Console.WriteLine(ex);
                            return StatusCode(500, new { message = "Server error", error = ex.Message });
                        }
                    }
                }

                if (rowsAffected > 0)
                {
                    return Ok(new { message = "Parameter and related options deleted successfully", parameterId = id });
                }
                else
                {
                    return NotFound(new { message = "Parameter not found" });
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine(ex);
                return StatusCode(500, new { message = "Server error", error = ex.Message });
            }
        }

        // Delete Module (and related parameters + options)
        [HttpDelete("module/{id}")]
        public IActionResult DeleteModule(int id)
        {
            if (id <= 0)
            {
                return BadRequest(new { message = "Invalid module ID" });
            }

            try
            {
                int rowsAffected;
                using (var connection = _database.GetConnection())
                {
                    connection.Open();

                    using (var transaction = connection.BeginTransaction())
                    {
                        try
                        {
                            // 1. Delete options related to parameters of this module
                            var deleteOptionsSql = @"
                        DELETE o 
                        FROM options o
                        INNER JOIN parameters p ON o.parameterId = p.id
                        WHERE p.moduleId = @moduleId";

                            using (var cmd = new MySqlCommand(deleteOptionsSql, connection, transaction))
                            {
                                cmd.Parameters.AddWithValue("@moduleId", id);
                                cmd.ExecuteNonQuery();
                            }

                            // 2. Delete parameters of this module
                            var deleteParametersSql = "DELETE FROM parameters WHERE moduleId = @moduleId";
                            using (var cmd = new MySqlCommand(deleteParametersSql, connection, transaction))
                            {
                                cmd.Parameters.AddWithValue("@moduleId", id);
                                cmd.ExecuteNonQuery();
                            }

                            // 3. Delete the module itself
                            var deleteModuleSql = "DELETE FROM modules WHERE id = @id";
                            using (var cmd = new MySqlCommand(deleteModuleSql, connection, transaction))
                            {
                                cmd.Parameters.AddWithValue("@id", id);
                                rowsAffected = cmd.ExecuteNonQuery();
                            }

                            transaction.Commit();
                        }
                        catch (Exception ex)
                        {
                            transaction.Rollback();
                            Console.WriteLine(ex);
                            return StatusCode(500, new { message = "Server error", error = ex.Message });
                        }
                    }
                }

                if (rowsAffected > 0)
                {
                    return Ok(new { message = "Module and all related data deleted successfully", moduleId = id });
                }
                else
                {
                    return NotFound(new { message = "Module not found" });
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine(ex);
                return StatusCode(500, new { message = "Server error", error = ex.Message });
            }
        }


        private string GenerateJwtToken(string id, string email)
        {
            var tokenHandler = new JwtSecurityTokenHandler();
            var key = Encoding.ASCII.GetBytes(jwtSecret);

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(new[]
                {
                new Claim("id", id),
                new Claim("email", email)
            }),
                Expires = DateTime.UtcNow.AddHours(1),
                SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
            };

            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);
        }

    }
}

public class UserRegisterRequest
{
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public required string Email { get; set; }
    public required string Password { get; set; }
    public int Type { get; set; }
}

public class OptionRequest
{
    public required string Name { get; set; }
    public required string Value { get; set; }
    public int ParameterId { get; set; }
}

// Request Models
public class LoginRequest
{
    public required string Email { get; set; }
    public required string Password { get; set; }
}

// Request model
public class DeleteRequest
{
    public required List<int> Ids { get; set; }
}

// DTOs
public class ModuleRequest
{
    public required string Name { get; set; }
    public int UserId { get; set; }
}

public class ParameterRequest
{
    public required string Name { get; set; }
    public required string SelectedOption { get; set; }
    public required string OptionName { get; set; }
    public required string Value { get; set; }
    public int ModuleId { get; set; }
}

public class ModuleResponse
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public int UserId { get; set; }
}

public class ParameterResponse
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string SelectedOption { get; set; }
    public required string OptionName { get; set; }
    public required string Value { get; set; }
    public int ModuleId { get; set; }
}

public class OptionResponse
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Value { get; set; }
    public int ParameterId { get; set; }
}

public class UpdateSelectedOptionRequest
{
    public int SelectedOption { get; set; }
}

public class ParameterUpdateRequest
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required List<OptionUpdateRequest> Options { get; set; }
}
public class ModuleUpdateRequest
{
    public int Id { get; set; }
    public required string Name { get; set; }
}

public class OptionUpdateRequest
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Value { get; set; }
}