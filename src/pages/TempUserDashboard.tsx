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
    const [srNo1, setSrNo1] = useState("");
    const [id1, setId1] = useState();
    const [srNo2, setSrNo2] = useState("");
    const [id2, setId2] = useState();
    const [srNo3, setSrNo3] = useState("");
    const [id3, setId3] = useState();
    const [srNo4, setSrNo4] = useState("");
    const [id4, setId4] = useState();
    const [srNo5, setSrNo5] = useState("");
    const [id5, setId5] = useState();
    const [srNo6, setSrNo6] = useState("");
    const [id7, setId7] = useState();
    const [id6, setId6] = useState();
    const [id8, setId8] = useState();
    const [id9, setId9] = useState();
    const [id10, setId10] = useState();
    const [srNo7, setSrNo7] = useState("");
    const [srNo8, setSrNo8] = useState("");
    const [srNo9, setSrNo9] = useState("");
    const [srNo10, setSrNo10] = useState("");
    const [takenTime, setTakenTime] = useState("");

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

                return {
                    srNo: row["SrNo"].toString() || 0,
                };
            });

            if (formatted.length > 0) setOpen(true);
            setRows(formatted);
            //   console.log(formatted);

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
            const res = await axios.post("http://localhost:5180/api/model/Data/import", rows);
            alert(`Uploaded ${res.data.inserted} rows`);
            //   try {
            //     const result = await axios.post("http://localhost:5180/apiMongoBackup/backup", rows);
            //     alert(`Uploaded ${res.data.inserted} rows`);
            //     console.log(result);
            //   } catch (error) {
            //     console.error(error);
            //   } finally {
            //     setOpen(false);
            //     setSelectedTab(1);
            //   }
        } catch (err) {
            console.error(err);
            alert("Error uploading data");
        } finally {
            setUploading(false);
            setOpen(false);
            setSelectedTab(1);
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

    const handleCheck = async () => {
        if (srNo1 === "" || srNo2 === "" || srNo3 === "" || srNo4 === "" || srNo5 === "" || srNo6 === "" || srNo7 === "" || srNo8 === "" || srNo9 === "" || srNo10 === "") {
            console.log("Error");
            return;
        }
        const startTime = performance.now(); // Start timer
        try {
            const res = await axios.post("http://localhost:5180/api/model/Data/data",
                {
                    "srNoArray": [
                        srNo1,
                        srNo2,
                        srNo3,
                        srNo4,
                        srNo5,
                        srNo6,
                        srNo7,
                        srNo8,
                        srNo9,
                        srNo10
                    ]
                }
            );
            const endTime = performance.now(); // End timer
            const duration = endTime - startTime; // Duration in milliseconds

            console.log("Response Data:", res.data);
            setTakenTime(duration.toFixed(2));
            setId1(res.data.ids[0]);
            setId2(res.data.ids[1]);
            setId3(res.data.ids[2]);
            setId4(res.data.ids[3]);
            setId5(res.data.ids[4]);
            setId6(res.data.ids[5]);
            setId7(res.data.ids[6]);
            setId8(res.data.ids[7]);
            setId9(res.data.ids[8]);
            setId10(res.data.ids[9]);
        } catch (e) {
            console.error(e);
        }
    }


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
                                        selectedTab === 1 ? (<div style={{
                                            display: "flex",
                                            flexDirection: "column",
                                            justifyContent: "center",
                                            alignItems: "center",
                                            width: "1200px",
                                        }}>
                                            {/* <TableComponent /> */}
                                            <div style={{
                                                display: "flex",
                                                flexDirection: "row",
                                                width: "600px",
                                                justifyContent: "space-between",
                                                alignItems: "center"
                                            }}>
                                                <Form.Group className="mb-3" controlId="formBasicText1">
                                                    <Form.Label>Sr no 1</Form.Label>
                                                    <Form.Control type="text" placeholder="Sr no" onChange={(e) => setSrNo1(e.target.value)} />
                                                    <Form.Text className="text-muted">
                                                        {
                                                            id1 ? `Id = ${id1}`: "value will appear here"
                                                        }
                                                    </Form.Text>
                                                </Form.Group>
                                                <Form.Group className="mb-3" controlId="formBasicText2">
                                                    <Form.Label>Sr no 2</Form.Label>
                                                    <Form.Control type="text" placeholder="Sr no" onChange={(e) => setSrNo2(e.target.value)} />
                                                    <Form.Text className="text-muted">
                                                        {
                                                            id2 ? `Id = ${id2}` : "value will appear here"
                                                        }
                                                    </Form.Text>
                                                </Form.Group>
                                            </div>
                                            <div style={{
                                                display: "flex",
                                                flexDirection: "row",
                                                width: "600px",
                                                justifyContent: "space-between",
                                                alignItems: "center"
                                            }}>
                                                <Form.Group className="mb-3" controlId="formBasicText3" >
                                                    <Form.Label>Sr no 3</Form.Label>
                                                    <Form.Control type="text" placeholder="Sr no" onChange={(e) => setSrNo3(e.target.value)} />
                                                    <Form.Text className="text-muted">
                                                        {
                                                            id3 ? `Id = ${id3}` : "value will appear here"
                                                        }
                                                    </Form.Text>
                                                </Form.Group>
                                                <Form.Group className="mb-3" controlId="formBasicText4">
                                                    <Form.Label>Sr no 4</Form.Label>
                                                    <Form.Control type="text" placeholder="Sr no" onChange={(e) => setSrNo4(e.target.value)} />
                                                    <Form.Text className="text-muted">
                                                        {
                                                            id4 ? `Id = ${id4}` : "value will appear here"
                                                        }
                                                    </Form.Text>
                                                </Form.Group>
                                            </div>
                                            <div style={{
                                                display: "flex",
                                                flexDirection: "row",
                                                width: "600px",
                                                justifyContent: "space-between",
                                                alignItems: "center"
                                            }}>
                                                <Form.Group className="mb-3" controlId="formBasicText5">
                                                    <Form.Label>Sr no 5</Form.Label>
                                                    <Form.Control type="text" placeholder="Sr no" onChange={(e) => setSrNo5(e.target.value)} />
                                                    <Form.Text className="text-muted">
                                                        {
                                                            id5 ? `Id = ${id5}` : "value will appear here"
                                                        }
                                                    </Form.Text>
                                                </Form.Group>
                                                <Form.Group className="mb-3" controlId="formBasicText6">
                                                    <Form.Label>Sr no 6</Form.Label>
                                                    <Form.Control type="text" placeholder="Sr no" onChange={(e) => setSrNo6(e.target.value)} />
                                                    <Form.Text className="text-muted">
                                                        {
                                                            id6 ? `Id = ${id6}` : "value will appear here"
                                                        }
                                                    </Form.Text>
                                                </Form.Group>
                                            </div>
                                            <div style={{
                                                display: "flex",
                                                flexDirection: "row",
                                                width: "600px",
                                                justifyContent: "space-between",
                                                alignItems: "center"
                                            }}>
                                                <Form.Group className="mb-3" controlId="formBasicText7">
                                                    <Form.Label>Sr no 7</Form.Label>
                                                    <Form.Control type="text" placeholder="Sr no" onChange={(e) => setSrNo7(e.target.value)} />
                                                    <Form.Text className="text-muted">
                                                        {
                                                            id7 ? `Id = ${id7}` : "value will appear here"
                                                        }
                                                    </Form.Text>
                                                </Form.Group>
                                                <Form.Group className="mb-3" controlId="formBasicText8">
                                                    <Form.Label>Sr no 8</Form.Label>
                                                    <Form.Control type="text" placeholder="Sr no" onChange={(e) => setSrNo8(e.target.value)} />
                                                    <Form.Text className="text-muted">
                                                        {
                                                            id8 ? `Id = ${id8}` : "value will appear here"
                                                        }
                                                    </Form.Text>
                                                </Form.Group>
                                            </div>
                                            <div style={{
                                                display: "flex",
                                                flexDirection: "row",
                                                width: "600px",
                                                justifyContent: "space-between",
                                                alignItems: "center"
                                            }}>
                                                <Form.Group className="mb-3" controlId="formBasicText9">
                                                    <Form.Label>Sr no 9</Form.Label>
                                                    <Form.Control type="text" placeholder="Sr no" onChange={(e) => setSrNo9(e.target.value)} />
                                                    <Form.Text className="text-muted">
                                                        {
                                                            id9 ? `Id = ${id9}` : "value will appear here"
                                                        }
                                                    </Form.Text>
                                                </Form.Group>
                                                <Form.Group className="mb-3" controlId="formBasicText10">
                                                    <Form.Label>Sr no 10</Form.Label>
                                                    <Form.Control type="text" placeholder="Sr no" onChange={(e) => setSrNo10(e.target.value)} />
                                                    <Form.Text className="text-muted">
                                                        {
                                                            id10 ? `Id = ${id10}` : "value will appear here"
                                                        }
                                                    </Form.Text>
                                                </Form.Group>
                                            </div>
                                            <div style={{
                                                display: "flex",
                                                flexDirection: "column",
                                                width: "600px",
                                                justifyContent: "center",
                                                alignItems: "center"
                                            }}>
                                                <button className="input" onClick={() => handleCheck()}>
                                                    Submit
                                                </button>
                                                <div style={{
                                                    color: "red",
                                                    fontWeight: "800",
                                                    fontSize: "17px",
                                                }}>
                                                    {
                                                        takenTime ? `Request completed in ${takenTime} ms` : "Request completed time will display here"
                                                    }
                                                </div>
                                            </div>
                                        </div>) : (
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
                                                        {/* <Typography id="modal-modal-description" sx={{ mt: 2, mb: 5, }}>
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
                            </Typography> */}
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