import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import ArrowDropUpIcon from '@mui/icons-material/ArrowDropUp';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Modal from '@mui/material/Modal';
import SpinLoader from "../components/SpinLoader.tsx";
import SingleParameterReportDownload from "../components/SingleParameterReportDownload.js";
import ModuleReportDownload from "../components/ModuleReportDownload.js"

// delete icon
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';



interface User {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
}

const columns: GridColDef[] = [
  { field: 'id', headerName: 'ID', width: 70 },
  { field: 'firstname', headerName: 'First name', width: 230 },
  { field: 'lastname', headerName: 'Last name', width: 230 },
  {
    field: 'email',
    headerName: 'Email',
    width: 250,
  },
  {
    field: 'type',
    headerName: 'Role',
    width: 150,
    valueGetter: (value, row) => {
      if (value === 1) {
        return 'User';
      } else if (value === 2) {
        return 'Supervisor';
      } else if (value === 3) {
        return 'Manager';
      } else {
        return 'Admin';
      }
    },
  }
];

// const paginationModel = { page: 0, pageSize: 5 };

const AdminDashboard = () => {

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login";
    }
  }, []);

  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState([]);
  const [selectedTab, setSelectedTab] = useState(1);
  const [searchedString, setSearchedString] = useState("");
  const [selectedUser, setSelectedUser] = useState();
  const [parameters, setParameters] = useState([]);
  const [selectedOptionIdArray, setSelectedOptionIdArray] = useState(new Map());
  const [modules, setModules] = useState([]);
  const [expandedChip, setExpandedChip] = useState(null);
  const [open, setOpen] = React.useState(false);
  const [moduleName, setModuleName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingParameter, setIsLoadingParameter] = useState(false);

  const retriveParameters = async (id) => {
    setLoading(true);
    try {
      const res = await axios.get(`http://localhost:5180/api/users/parameter/${id}`);
      console.log(res);
      let temp = res.data;
      for (let i = 0; i < res.data.length; i++) {
        let opt = await axios.get(`http://localhost:5180/api/users/option/${res.data[i].id}`);
        const tempMap = selectedOptionIdArray;
        tempMap.set(res.data[i].id, res.data[i].selectedOption);
        setSelectedOptionIdArray(tempMap);
        temp[i].options = opt.data;
      }
      setParameters(temp);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (expandedChip !== null)
      retriveParameters(expandedChip);
  }, [isLoadingParameter]);

  const filteredUsers = useMemo(() => {
    if (!searchedString) return [];
    return users.filter((user: User) =>
      user.firstname.toLowerCase().includes(searchedString) ||
      user.lastname.toLowerCase().includes(searchedString) ||
      user.email.toLowerCase().includes(searchedString)
    );
  }, [users, searchedString]);

  const fetchUsers = async (type) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`http://localhost:5180/api/users/all`, {
        params: { type },
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(res.data);
    } catch (err) {
      console.error(err);
      setUsers([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers(filter);
  }, [filter]);

  useEffect(() => {
    retriveModuleData(selectedUser);
  }, [selectedUser, isLoading])

  const paginationModel = { page: 0, pageSize: 5 };

  const deleteSelectedUsers = async () => {

    console.log(selected);
    if (selected.length === 0) {
      alert("No users selected");
      return;
    }
    if (!window.confirm("Are you sure you want to delete selected users?")) return;

    try {
      const token = localStorage.getItem("token");
      await axios.post(`http://localhost:5180/api/users/delete`,
        { ids: selected },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchUsers(filter); // refresh after delete
      setSelected([]); // clear selection
    } catch (err) {
      console.error(err);
    }
  };

  const handleTabChange = async (num) => {
    if (num !== selectedTab) {
      setSelectedTab(num);
    }
  };

  const handleSearch = (str: string) => {
    setSearchedString(str.toLowerCase());
  };

  const handleUserListClick = async (user) => {
    setSearchedString("");
    setSelectedUser(user);
  }

  const retriveModuleData = async (user) => {
    try {
      const userId = user.id;
      const res = await axios.get(`http://localhost:5180/api/users/module/${userId}`);
      console.log(res);
      setModules(res.data);
    } catch (error) {
      console.log(error);
    }
  }

  const toggleChip = (chipId: number) => {
    if (chipId !== expandedChip) retriveParameters(chipId);
    setExpandedChip((prev) => (prev === chipId ? null : chipId));
  };

  const handleParameterChange = (parameterId: number, newName: string) => {
    setParameters((prev) =>
      prev.map((p) =>
        p.id === parameterId ? { ...p, name: newName } : p
      )
    );
  };

  const handleModuleChange = (moduleId: number, newName: string) => {
    setModules((prev) =>
      prev.map((p) =>
        p.id === moduleId ? { ...p, name: newName } : p
      )
    );
  };

  // Update option (name or value)
  const handleOptionChange = (
    parameterId: number,
    optionId: number,
    field: "value" | "name",
    newValue: string
  ) => {
    setParameters((prev) =>
      prev.map((p) =>
        p.id === parameterId
          ? {
            ...p,
            options: p.options.map((opt) =>
              opt.id === optionId ? { ...opt, [field]: newValue } : opt
            ),
          }
          : p
      )
    );
  };

  const handleAddParameter = async () => {
    let res;
    setIsLoading(true);
    try {
      res = await axios.post("http://localhost:5180/api/Users/parameter", {
        name: "Parameter",
        selectedOption: "1",
        optionName: "string",
        value: "string",
        moduleId: expandedChip,
      });
      console.log(res);
      let tempParameter = {
        id: res.data.parameterId,
        name: "",
        moduleId: expandedChip,
        selectedOption: 1,
        options: [
          { id: Date.now(), name: "", value: "" },
        ]
      }
      setParameters((prev) => [...prev, tempParameter]);
    } catch (e) {
      console.log(e);
    } finally {
      setIsLoading(false);
    }
  }

  // Add new option
  const handleAddOption = (parameterId: number) => {
    setParameters((prev) =>
      prev.map((p) =>
        p.id === parameterId
          ? {
            ...p,
            options: [
              ...p.options,
              { id: Date.now(), name: "", value: "" }, // temporary ID
            ],
          }
          : p
      )
    );
  };

  // Apply changes: call backend
  const handleApply = async (id: number) => {
    try {
      const parameter = parameters.find((p) => p.id === id);
      if (!parameter) return;

      const payload = {
        id: parameter.id,
        name: parameter.name,
        options: parameter.options.map((opt) => ({
          id: opt.id > 100000 ? 0 : opt.id, // backend assigns real ID for new ones
          name: opt.name,
          value: opt.value,
        })),
      };

      await axios.put(
        `http://localhost:5180/api/users/parameter/${id}`,
        payload
      );

      alert("Changes saved successfully!");
    } catch (error) {
      console.error(error);
      alert("Failed to save changes.");
    }
  };

  // Apply changes: call backend
  const handleApplyChanges = async (id: number) => {
    try {
      const module = modules.find((m) => m.id === id);
      if (!module) return;

      const payload = {
        id: module.id,
        name: module.name,
      };

      await axios.put(
        `http://localhost:5180/api/users/module/${id}`,
        payload
      );

      alert("Changes saved successfully!");
    } catch (error) {
      console.error(error);
      alert("Failed to save changes.");
    }
  };

  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  const style = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: 400,
    bgcolor: 'background.paper',
    border: '1px solid #000',
    boxShadow: 24,
    p: 4,
  };

  const handleAddModule = async () => {
    try {
      setIsLoading(true);
      // console.log(moduleName, selectedUser.id);
      const res = await axios.post(`http://localhost:5180/api/users/module`, {
        name: moduleName,
        userId: selectedUser.id
      });
      console.log(res);
    } catch (error) {
      console.log(error);
    } finally {
      setIsLoading(false);
      setOpen(false);
    }
  }

  const handleDeleteOption = async (optId) => {
    if (optId > 100000) return;
    if (!window.confirm("Are you sure you want to delete selected users?")) return;
    try {
      setIsLoadingParameter(true);
      let res = await axios.delete(`http://localhost:5180/api/users/option/${optId}`);
      console.log(res);
      alert("Selected option deleted successfully!");
    } catch (error) {
      console.log(error);
      alert("There is an error while deleting the option, Please try again.");
    } finally {
      setIsLoadingParameter(false);
    }
  };

  const handleDeleteParameter = async (paraId) => {
    if (!window.confirm("Are you sure you want to delete selected users?")) return;
    try {
      setIsLoadingParameter(true);
      let res = await axios.delete(`http://localhost:5180/api/users/parameter/${paraId}`);
      console.log(res);
      alert("Parameter deleted successfully!");
    } catch (error) {
      console.log(error);
      alert("There is an error while deleting the parameter, Please try again.");
    } finally {
      setIsLoadingParameter(false);
    }
  };

  const handleDeleteModule = async (modId) => {
    if (!window.confirm("Are you sure you want to delete selected users?")) return;
    try {
      setIsLoading(true);
      let res = await axios.delete(`http://localhost:5180/api/users/module/${modId}`);
      console.log(res);
      alert("Parameter deleted successfully!");
    } catch (error) {
      console.log(error);
      alert("There is an error while deleting the parameter, Please try again.");
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="main-container">
      <nav className="admin-nav-bar">
        <div className="admin-nav-content-container">
          <div className="admin-nav-logo-container">
            <h2>Admin Dashboard</h2>
            <div className="tabs-container">
              <div className="tab-container">
                <div className="tab" onClick={() => handleTabChange(1)}>
                  <div className={"indicator" + (selectedTab === 1 ? " active-indicator" : "")}>
                    USERS' DATA
                  </div>
                </div>
                <div className="tab" onClick={() => handleTabChange(2)}>
                  <div className={"indicator" + (selectedTab === 2 ? " active-indicator" : "")}>EDIT CONFIGURATION</div>
                </div>
              </div>
            </div>
          </div>
          <div className="admin-nav-option-container">
            <h4 style={{ color: "red", cursor: "pointer" }} onClick={() => {
              localStorage.clear();
              window.location.href = "/login";
            }}>LOGOUT</h4>
          </div>
        </div>
      </nav>
      <div className="admin-container">
        {selectedTab === 1 ?
          (<>
            <div className="option-container">
              <div>
                <label style={{ marginRight: "10px" }}>Filter by Role:</label>
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  style={{ padding: "5px", width: "100px" }}
                >
                  <option value="all">All</option>
                  <option value="1">User</option>
                  <option value="2">Supervisor</option>
                  <option value="3">Manager</option>
                  <option value="4">Admin</option>
                </select>
              </div>
              <Button
                variant="contained"
                color="error"
                style={{ marginLeft: "20px" }}
                onClick={() => deleteSelectedUsers()}
                disabled={!(selected.length > 0)}
              >
                <DeleteForeverIcon /> Delete selected
              </Button>
            </div>
            <Paper sx={{ height: 400, width: '100%' }}>
              <DataGrid
                rows={users}
                columns={columns}
                initialState={{ pagination: { paginationModel } }}
                pageSizeOptions={[5, 10]}
                checkboxSelection
                loading={loading}
                onRowSelectionModelChange={(data) => {
                  const dataArray = Array.from(data.ids);
                  setSelected(dataArray)
                  console.log(dataArray);

                }}
                sx={{ border: 0 }}
              />
            </Paper>
          </>) : (<>
            <div className="choose-user-container">
              <div className="search-container">
                <input
                  type="text"
                  name="search-bar"
                  id="search-bar"
                  placeholder="Search using name or email address"
                  value={searchedString}
                  onChange={(e) => handleSearch(e.target.value)}
                />
                <div className="search-results-container">
                  {searchedString && filteredUsers.length > 0 ? (
                    <ul>
                      {filteredUsers.map((user) => (
                        <li key={user.id} onClick={() => handleUserListClick(user)} style={{ padding: "6px", borderBottom: "1px solid #ddd", fontSize: "17px" }}>
                          <strong>{user.firstname} {user.lastname}</strong> - {user.email} - {user.type === 1 ? "User" : user.type === 2 ? "Supervisor" : user.type === 3 ? "Manager" : "Admin"}
                        </li>
                      ))}
                    </ul>
                  ) : searchedString ? (
                    <p style={{ fontSize: "15px" }}>No results found</p>
                  ) : (
                    <p style={{ fontSize: "15px" }}>Type to search users...</p>
                  )}
                </div>
                {
                  selectedUser ? (
                    <>
                      <div style={{ padding: "6px", borderBottom: "1px solid #ddd" }}>
                        <strong>{selectedUser.firstname} {selectedUser.lastname}</strong> - {selectedUser.email} - {selectedUser.type === 1 ? "User" : selectedUser.type === 2 ? "Supervisor" : selectedUser.type === 3 ? "Manager" : "Admin"}
                      </div>
                      <div className="user-content adm-content">
                        <div className="chips-container">
                          {modules && modules.length > 0 && modules.map((module) => (
                            <div
                              key={module.id}
                              className={`chip adm-chip ${expandedChip === module.id ? "expanded" : ""}`}
                            >
                              <div
                                className="chip-header adm-chip-header"
                                onClick={() => toggleChip(module.id)}
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  cursor: "pointer"
                                }}
                              >
                                <input
                                  type="text"
                                  className="module-name"
                                  style={{
                                    margin: "10px 10px",
                                    zIndex: "100",
                                  }}
                                  value={module.name}
                                  onChange={(e) => handleModuleChange(module.id, e.target.value)}
                                  onClick={(e) => e.stopPropagation()}   // 👈 prevent toggle when editing
                                />
                                <div
                                  className="open-close-icon"
                                  style={{
                                    margin: "10px 10px",
                                    display: "flex",
                                    justifyContent: "center",
                                    alignItems: "center",
                                  }}
                                >
                                  {/* <ModuleReportDownload user={selectedUser} module={module} parameters={parameters} /> */}
                                  <input
                                    type="button"
                                    value="APPLY CHANGES"
                                    className="delete-module-btn"
                                    style={{ backgroundColor: "#89BF04" }}
                                    onClick={(e) => {
                                      e.stopPropagation();   // 👈 prevent toggle when clicking button
                                      handleApplyChanges(module.id);
                                    }}
                                  />
                                  <input
                                    type="button"
                                    value="DELETE MODULE"
                                    className="delete-module-btn"
                                    onClick={(e) => {
                                      e.stopPropagation();   // 👈 prevent toggle when clicking button
                                      handleDeleteModule(module.id);
                                    }}
                                  />
                                  {expandedChip === module.id ? <ArrowDropUpIcon /> : <ArrowDropDownIcon />}
                                </div>
                              </div>

                              {expandedChip === module.id && (
                                <div className="chip-content">
                                  {parameters && parameters.length > 0 && parameters.map((parameter) => (
                                    <div
                                      key={parameter.id}
                                      className='parameter-container adm-parameter-container'
                                    >
                                      {/* Header */}
                                      <div className="parameter-header adm-parameter-header" style={{
                                        margin: "10px 10px"
                                      }}>
                                        <input type="text" name={'parameter' + parameter.id} id={'parameter' + parameter.id} value={parameter.name} onChange={(e) =>
                                          handleParameterChange(parameter.id, e.target.value)
                                        } />
                                      </div>

                                      <div className="parameter-body adm-parameter-body" style={{
                                        margin: "10px 0px 10px 50px"
                                      }}>
                                        {parameter.options && parameter.options.length > 0 && parameter.options.map((opt) => (
                                          <div key={opt.id} className="option-input-data-container">
                                            <input type="text" name="option-name" id={"name" + opt.id} value={opt.name} onChange={(e) =>
                                              handleOptionChange(parameter.id, opt.id, "name", e.target.value)
                                            } />
                                            <input type="text" name="option-value" id={"value" + opt.id} value={opt.value} onChange={(e) =>
                                              handleOptionChange(parameter.id, opt.id, "value", e.target.value)
                                            } />
                                            <input type="button" style={{ backgroundColor: "#C62828", color: "#efefef" }} value="DELETE" onClick={() => handleDeleteOption(opt.id)} />
                                          </div>
                                        ))}
                                        <input type="button" value="ADD OPTION" className="add-option-btn" onClick={() => handleAddOption(parameter.id)} />
                                      </div>
                                      {/* Tail: Apply button */}
                                      <div className="parameter-tail adm-parameter-tail">
                                        <input type="button"
                                          onClick={() => {
                                            console.log(`Apply clicked for parameter ${parameter.id}`);
                                            handleApply(parameter.id);
                                          }} style={{ backgroundColor: "#89BF04", color: "#efefef", cursor: "pointer" }} value="APPLY CHANGES"
                                        />
                                        <input type="button"
                                          onClick={() => {
                                            console.log(`Apply clicked for parameter ${parameter.id}`);
                                            handleDeleteParameter(parameter.id);
                                          }} style={{
                                            backgroundColor: "#C62828",
                                            color: "#efefef", cursor: "pointer", marginBottom: "20px"
                                          }} value="DELETE"
                                        />
                                        <SingleParameterReportDownload parameter={parameter} user={selectedUser} module={module} />
                                      </div>
                                    </div>
                                  ))}
                                  <input type="button" value="ADD PARAMETER"
                                    onClick={() => handleAddParameter()}
                                    className="add-module-button" style={{
                                      margin: "10px 0 20px 0",
                                      width: "70%",
                                      cursor: "pointer",
                                      backgroundColor: "#3d3d3d",
                                      color: "#eee",
                                    }} />
                                </div>
                              )}
                            </div>
                          ))}
                          <input type="button" value="ADD MODULE" className="add-module-button" onClick={handleOpen} />
                        </div>
                      </div>
                      <Modal
                        open={open}
                        onClose={handleClose}
                        aria-labelledby="modal-modal-title"
                        aria-describedby="modal-modal-description"
                      >
                        <Box sx={style}>
                          <Typography id="modal-modal-title" variant="h6" component="h2">
                            ADD PARAMETER
                          </Typography>
                          <Typography id="modal-modal-description" sx={{ mt: 2 }}>
                            <div className="add-module-form-container">
                              <label htmlFor="module-name">Module Name</label>
                              <input type="text" name="module-name" id="input-module-name" onChange={(e) => setModuleName(e.target.value)} placeholder="Enter module name" />
                            </div>
                          </Typography>
                          <Button className="input" style={
                            {
                              padding: "10px 9px",
                              margin: "5px 5px 5px 0",
                              borderRadius: "5px",
                              border: "1px solid #c1c1c1",
                            }
                          } onClick={() => handleAddModule()}>Add Module</Button>
                        </Box>
                      </Modal>
                      <Modal
                        open={isLoading}
                        // onClose={handleClose}
                        aria-labelledby="modal-modal-title"
                        aria-describedby="modal-modal-description"
                      >
                        <Box sx={{
                          position: 'absolute',
                          top: '50%',
                          left: '50%',
                          transform: 'translate(-50%, -50%)',
                          width: "auto",
                          height: "auto",
                          p: 4,
                        }}>
                          <SpinLoader />
                        </Box>
                      </Modal>
                    </>
                  ) : (<>
                  </>)
                }
              </div>
            </div>
          </>)
        }
      </div>
    </div>
  );
};

export default AdminDashboard;