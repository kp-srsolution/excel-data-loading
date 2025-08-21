import React, { useMemo, useState, useEffect } from "react";
import {
    useReactTable,
    getCoreRowModel,
    getSortedRowModel,
    flexRender,
    createColumnHelper,
} from "@tanstack/react-table";
import axios from "axios";

const TableComponent = () => {
    const [data, setData] = useState([]); // fetched rows
    const [pageIndex, setPageIndex] = useState(0); // current page (0-based)
    const [pageSize, setPageSize] = useState(10); // rows per page
    const [totalRows, setTotalRows] = useState(0); // backend total rows
    const [loading, setLoading] = useState(false);
    const [modelNameFilter, setModelNameFilter] = useState("");
    const [engineTypeFilter, setEngineTypeFilter] = useState("");
    const [barcodeFilter, setBarcodeFilter] = useState("");
    const [dateFilter, setDateFilter] = useState("");
    const [sortingCol, setSortingCol] = useState("");
    const [sortBy, setSortBy] = useState("");
    const [sortOrder, setSortOrder] = useState("");

    const columnHelper = createColumnHelper();

    // Fetch data from API whenever pageIndex or pageSize changes
    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const res = await axios.get("http://localhost:5180/api/model/ModelData/paged", {
                    params: {
                        page: pageIndex + 1, // API is 1-based
                        pageSize: pageSize,
                        engineTypeFilter: engineTypeFilter || null,
                        modelNameFilter: modelNameFilter || null,
                        dateFilter: dateFilter || null,
                        barcodeFilter: barcodeFilter || null,
                        sortBy: sortBy || null,
                        sortOrder: (sortOrder === "dsc" ? "desc" : "asc") || null,
                    },
                });

                setData(res.data.data); // rows
                setTotalRows(res.data.totalRecords); // backend count
            } catch (err) {
                console.error("Error fetching paginated data:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [pageIndex, pageSize, dateFilter, modelNameFilter, engineTypeFilter, barcodeFilter, sortOrder, sortBy]);

    const columns = useMemo(
        () => [
            columnHelper.accessor("srNo", {
                header: "Sr No",
                cell: (info) => info.getValue(),
            }),
            columnHelper.accessor("dateString", {
                header: "Date",
                cell: (info) => info.getValue(),
            }),
            columnHelper.accessor("barcode", {
                header: "Barcode",
                cell: (info) => info.getValue(),
            }),
            columnHelper.accessor("engineType", {
                header: "Engine Type",
                cell: (info) => info.getValue(),
            }),
            columnHelper.accessor("modelName", {
                header: "Model Name",
                cell: (info) => info.getValue(),
            }),
        ],
        []
    );

    const table = useReactTable({
        data,
        columns,
        pageCount: Math.ceil(totalRows / pageSize), // total pages from backend
        state: {
            pagination: { pageIndex, pageSize },
        },
        onPaginationChange: (updater) => {
            const newState =
                typeof updater === "function"
                    ? updater({ pageIndex, pageSize })
                    : updater;

            setPageIndex(newState.pageIndex);
            setPageSize(newState.pageSize);
        },
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        manualPagination: true, // ✅ important for server-side
    });

    const handleSorting = async (name, type) => {
        console.log(name, type);

        if (type == "asc" || type == "dsc") {
            if (name === "barcode")
                setSortBy("Barcode");
            else if (name === "dateString")
                setSortBy("Date");
            else if (name === "engineType")
                setSortBy("EngineType");
            else if (name === "modelName")
                setSortBy("ModelName");
            else {
                setSortBy("SrNo");
            }
            setSortingCol(name);
            setSortOrder(type);
        } else {
            setSortingCol("");
            setSortOrder("asc");
        }
    }

    return (
        <div className="table-container">
            {/* Table */}
            <table className="data-table">
                <thead>
                    {table.getHeaderGroups().map((headerGroup) => (
                        <tr key={headerGroup.id} className="data-table-row">
                            {table.getHeaderGroups()[0].headers.map((header) => (
                                <th key={header.id} className="data-table-header">
                                    {/* Render input box only if the column is filterable */}
                                    {header.column.id === "dateString" && (
                                        <input
                                            type="text"
                                            placeholder="Search date..."
                                            value={dateFilter}
                                            onChange={(e) => setDateFilter(e.target.value)}
                                            className="table-filter-input"
                                        />
                                    )}
                                    {header.column.id === "modelName" && (
                                        <input
                                            type="text"
                                            placeholder="Search model..."
                                            value={modelNameFilter}
                                            onChange={(e) => setModelNameFilter(e.target.value)}
                                            className="table-filter-input"
                                        />
                                    )}
                                    {header.column.id === "engineType" && (
                                        <input
                                            type="text"
                                            placeholder="Search engine..."
                                            value={engineTypeFilter}
                                            onChange={(e) => setEngineTypeFilter(e.target.value)}
                                            className="table-filter-input"
                                        />
                                    )}
                                    {header.column.id === "barcode" && (
                                        <input
                                            type="text"
                                            placeholder="Search barcode..."
                                            value={barcodeFilter}
                                            onChange={(e) => setBarcodeFilter(e.target.value)}
                                            className="table-filter-input"
                                        />
                                    )}
                                </th>
                            ))}
                        </tr>
                    ))}
                </thead>
                <thead>
                    {table.getHeaderGroups().map((headerGroup) => (
                        <tr key={headerGroup.id} className="data-table-row">
                            {headerGroup.headers.map((header) => {
                                const currentSort = header.column.id === sortingCol ? sortOrder : null;

                                return (
                                    <th
                                        key={header.id}
                                        className="data-table-header"
                                        onClick={() => {
                                            // toggle sort direction
                                            let nextOrder = "asc";
                                            if (currentSort === "asc") nextOrder = "dsc";
                                            else if (currentSort === "dsc") nextOrder = null;

                                            handleSorting(header.column.id, nextOrder);
                                        }}
                                    >
                                        {flexRender(header.column.columnDef.header, header.getContext())}
                                        {{
                                            asc: " 🔼 ",
                                            dsc: " 🔽 ",
                                        }[currentSort] ?? null}
                                    </th>
                                );
                            })}
                        </tr>
                    ))}
                </thead>
                <tbody>
                    {table.getRowModel().rows.map((row) => (
                        <tr key={row.id} className="data-table-row">
                            {row.getVisibleCells().map((cell) => (
                                <td key={cell.id} className="data-table-cell">
                                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                </td>
                            ))}
                        </tr>
                    ))}

                    {/* Empty rows while loading */}
                    {loading && (
                        <tr>
                            <td colSpan={columns.length}>Loading data...</td>
                        </tr>
                    )}
                </tbody>
            </table>

            {/* Pagination */}
            <div className="table-pagination">
                <button
                    onClick={() => setPageIndex(0)}
                    disabled={pageIndex === 0}
                    className="pagination-button"
                >
                    ⏮ First
                </button>
                <button
                    onClick={() => setPageIndex((old) => Math.max(old - 1, 0))}
                    disabled={pageIndex === 0}
                    className="pagination-button"
                >
                    ⬅️ Prev
                </button>
                <span className="pagination-info">
                    Page {pageIndex + 1} of {table.getPageCount()}
                </span>
                <button
                    onClick={() =>
                        setPageIndex((old) => (old < table.getPageCount() - 1 ? old + 1 : old))
                    }
                    disabled={pageIndex >= table.getPageCount() - 1}
                    className="pagination-button"
                >
                    Next ➡️
                </button>
                <button
                    onClick={() => setPageIndex(table.getPageCount() - 1)}
                    disabled={pageIndex >= table.getPageCount() - 1}
                    className="pagination-button"
                >
                    Last ⏭
                </button>

                {/* Rows per page */}
                <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="page-size-select"
                >
                    {[5, 10, 20, 50, 100].map((size) => (
                        <option key={size} value={size}>
                            Show {size}
                        </option>
                    ))}
                </select>
            </div>
        </div>
    );
};

export default TableComponent;