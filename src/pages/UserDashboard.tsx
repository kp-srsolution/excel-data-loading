// Dashboard.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import ArrowDropUpIcon from '@mui/icons-material/ArrowDropDown';
import * as XLSX from "xlsx";
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Modal from '@mui/material/Modal';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import TableComponent from "../components/TableComponent";
import LogoutIcon from '@mui/icons-material/Logout';
import LogoAnimation from "./LogoAnimation.tsx";
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import HomeIcon from '@mui/icons-material/Home';
import Form from 'react-bootstrap/Form';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [logoLoading, setLogoLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTab, setSelectedTab] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [rows, setRows] = useState([]);
  const [open, setOpen] = React.useState(false);
  const [minDone, setMinDone] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);

  // Start the 4s minimum timer
  useEffect(() => {
    const t = setTimeout(() => setMinDone(true), 4000);
    return () => clearTimeout(t);
  }, []);

  // Trigger fade-out when loading completes but before unmounting
  useEffect(() => {
    if (!loading && minDone) {
      setFadeOut(true);
      const timeout = setTimeout(() => setLogoLoading(false), 800); // match transition duration
      return () => clearTimeout(timeout);
    }
  }, [loading, minDone]);

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = new Uint8Array(evt.target.result);
      const workbook = XLSX.read(data, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];

      const jsonData = XLSX.utils.sheet_to_json(sheet, { defval: "" });

      // Map Excel columns to your DTO fields
      const formatted = jsonData.map((row) => {
        // Try to format date to dd-MM-yyyy
        let dateStr = "";
        if (row.Date) {
          const parsed = new Date(row.Date);
          if (!isNaN(parsed)) {
            const dd = String(parsed.getDate()).padStart(2, "0");
            const mm = String(parsed.getMonth() + 1).padStart(2, "0");
            const yyyy = parsed.getFullYear();
            dateStr = `${dd}-${mm}-${yyyy}`;
          } else {
            dateStr = row.Date; // keep as string if already dd-MM-yyyy
          }
        }

        return {
          srNo: row["Sr No"] || 0,
          dateString: dateStr,
          barcode: row["Barcode"] || "",
          engineType: row["Engine Type"] || "",
          modelName: row["Model Name"] || ""
        };
      });

      if (formatted.length > 0) setOpen(true);
      setRows(formatted);
    };
    reader.readAsArrayBuffer(file);
  };

  const style = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: 700,
    bgcolor: 'background.paper',
    border: '1px solid #000',
    boxShadow: 24,
    p: 4,
  };

  const handleUpload = async () => {
    if (rows.length === 0) {
      alert("No data to upload!");
      return;
    }
    setUploading(true);
    try {
      const res = await axios.post("http://localhost:5180/api/model/modeldata/import", rows);

      try {
        const result = await axios.post("http://localhost:5180/apiMongoBackup/backup", rows);
        alert(`Uploaded ${res.data.inserted} rows`);
        console.log(result);
      } catch (error) {
        console.error(error);
      } finally {
        setOpen(false);
        setSelectedTab(1);
      }
    } catch (err) {
      console.error(err);
      alert("Error uploading data");
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      setError("No token found. Please login.");
      setLoading(false);
      window.location.href = "/login";
      return;
    }

    axios
      .get("http://localhost:5180/api/users/verify", {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then((res) => {
        setLoading(false);
        if (res.data.user.type === "4") {
          window.location.href = "/admin"
        }
      })
      .catch((err) => {
        setError("Session expired or invalid token. Please login again.");
        setLoading(false);
        localStorage.removeItem("token");
        window.location.href = "/login";
      });

    // retriveData();

  }, []);

  if (error) return <p style={{ color: "red" }}>{error}</p>;

  const handleTabChange = async (num) => {
    if (num !== selectedTab) {
      setSelectedTab(num);
    }
  };

  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  const sampleData = [
    { srNo: 1, dateString: "12-08-2023", barcode: "B123", engineType: "V8", modelName: "Model X" },
    { srNo: 2, dateString: "13-08-2023", barcode: "B456", engineType: "V6", modelName: "Model Y" },
    { srNo: 3, dateString: "14-08-2023", barcode: "B789", engineType: "Hybrid", modelName: "Model Z" },
    // … add more
  ];


  return (
    <div className="main-container">
      {
        logoLoading ? (
          <div className={`logo-container ${fadeOut ? "fade-out" : ""}`}>
            <LogoAnimation />
          </div>
        ) : null
      }
      {
        loading ? null :
          (
            <>
              <nav className="user-navbar" style={{ backgroundColor: "white" }}>
                <div className="admin-nav-content-container">
                  <div className="admin-navbar-sub-container">
                    <img src="/logo2.png" alt="Logo" className="navbar-logo" />
                    <div className="tabs-container">
                      <div className="tab-container">
                        <div className="tab" onClick={() => handleTabChange(1)}>
                          <div className={"indicator" + (selectedTab === 1 ? " active-indicator" : "")}>
                            <HomeIcon style={{
                              marginRight: "7px",
                            }} /> HOME
                          </div>
                        </div>
                        <div className="tab" onClick={() => handleTabChange(2)}>
                          <div className={"indicator" + (selectedTab === 2 ? " active-indicator" : "")}>
                            <CloudUploadIcon style={{
                              marginRight: "7px",
                            }} />UPLOAD DATA</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="admin-navbar-sub-container">
                    <div style={{ color: "red", cursor: "pointer", display: "flex", flexDirection: "row", justifyContent: "center", alignItems: "center", fontWeight: "700" }} onClick={() => {
                      localStorage.clear();
                      window.location.href = "/login";
                    }}>
                      LOGOUT
                      <LogoutIcon style={{
                        fontSize: "17px", marginLeft: "5px"
                      }} />
                    </div>
                  </div>
                </div>
              </nav>
              <div className="user-dashboard-container">
                <div className="user-content">
                  {
                    selectedTab === 1 ? (<>
                      <TableComponent />
                    </>) : (
                      <div className="upload-container">
                        <h2 className="upload-title" style={{
                          paddingTop: "20px",
                          marginBottom: "20px"
                        }}>Upload Excel</h2>
                        {/* <input type="file" style={{ fontSize: "15px" }} className="input file-input upload-input" accept=".xlsx,.xls" onChange={handleFile} /> */}
                        <Form.Group controlId="formFile" className="mb-3">
                          {/* <Form.Label>Default file input example</Form.Label> */}
                          <Form.Control type="file" style={{ fontSize: "17px" }} onChange={handleFile} />
                        </Form.Group>
                        <Modal
                          open={open}
                          onClose={handleClose}
                          aria-labelledby="modal-modal-title"
                          aria-describedby="modal-modal-description"
                        >
                          <Box sx={style}>
                            <Typography id="modal-modal-title" variant="h6" component="h2">
                              EXCEL FILE DATA
                            </Typography>
                            <Typography id="modal-modal-description" sx={{ mt: 2, mb: 5, }}>
                              <div className="add-module-form-container upload-preview-data-container">
                                {rows.length > 0 && (
                                  <>
                                    <table className="upload-preview-data-table">
                                      <thead className="upload-preview-data-table-thead">
                                        <tr className="upload-preview-data-table-tr">
                                          <th className="upload-preview-data-table-th">Sr No</th>
                                          <th className="upload-preview-data-table-th">Date</th>
                                          <th className="upload-preview-data-table-th">Barcode</th>
                                          <th className="upload-preview-data-table-th">Engine Type</th>
                                          <th className="upload-preview-data-table-th">Model Name</th>
                                        </tr>
                                      </thead>
                                      <tbody className="upload-preview-data-table-tbody">
                                        {rows.map((r, idx) => (
                                          <tr className="upload-preview-data-table-tr" key={idx}>
                                            <td className="upload-preview-data-table-td">{r.srNo}</td>
                                            <td className="upload-preview-data-table-td">{r.dateString}</td>
                                            <td className="upload-preview-data-table-td">{r.barcode}</td>
                                            <td className="upload-preview-data-table-td">{r.engineType}</td>
                                            <td className="upload-preview-data-table-td">{r.modelName}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                    <p className="mt-2 text-gray-600">Showing first 10 rows only</p>
                                  </>
                                )}
                              </div>
                            </Typography>
                            <div style={{
                              display: "flex",
                              flexDirection: "row",
                              width: "100%",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}>
                              <Button className="input" style={
                                {
                                  padding: "8px 9px",
                                  margin: "5px 5px 5px 0",
                                  borderRadius: "5px",
                                  border: "1px solid #1e76d2",
                                }
                              } onClick={() => handleClose()}>Close</Button>
                              <Button
                                onClick={handleUpload}
                                disabled={uploading}
                                className="upload-input"
                                style={{
                                  border: "1px solid #c1c1c1",
                                  padding: "8px 9px",
                                  margin: "5px 5px 5px 0",
                                  backgroundColor: "#1e76d2",
                                  color: "#efefef",
                                }}
                              >
                                {uploading ? "Uploading..." : (
                                  <>
                                    <CloudUploadIcon style={{
                                      marginRight: "7px",
                                    }} />
                                    Upload to server
                                  </>
                                )}
                              </Button>
                            </div>
                          </Box>
                        </Modal>
                      </div>
                    )
                  }
                </div>
              </div>
            </>
          )
      }
    </div>
  );
}