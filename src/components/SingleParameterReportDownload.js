// SingleParameterReportDownload.js
import React from "react";
import { PDFDownloadLink } from "@react-pdf/renderer";
import SingleParameterReport from "./SingleParameterReport";

const SingleParameterReportDownload = ({ parameter, user, module }) => {
  return (
    <div>
      <PDFDownloadLink
        document={<SingleParameterReport parameter={parameter} user={user} module={module} />}
        fileName={`parameter_${parameter.id}.pdf`}
        style={{
          textDecoration: "none",
          padding: "8px 12px",
          color: "#fff",
          backgroundColor: "#007BFF",
          borderRadius: "5px"
        }}
      >
        {({ loading }) => (loading ? "Generating report..." : "Download Report")}
      </PDFDownloadLink>
    </div>
  );
};

export default SingleParameterReportDownload;