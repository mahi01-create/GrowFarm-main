import React, { useEffect, useState } from "react";
import { Alert, Button, Modal, Table } from "react-bootstrap";
import Moment from "moment";
import jsPDF from "jspdf";
import "jspdf-autotable";
import "./SchemesMain.css";

function getFarmerFromStorage() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function Schemes() {
  const [schemedata, setschemedata] = useState([]);
  const [morebtntry, setmorebtntry] = useState(null);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const farmer = getFarmerFromStorage();

  useEffect(() => {
    if (!farmer) return;
    getschemedata();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function getschemedata() {
    if (!farmer || !farmer.Farmerid) return;
    const category = encodeURIComponent(farmer.Category || "All");
    const farmerType = encodeURIComponent(farmer.Farmertype || "All");
    const farmerId = encodeURIComponent(farmer.Farmerid);

    setLoading(true);
    fetch(
      `http://localhost:8000/farmer/eligibleschemes/${category}/${farmerType}/${farmerId}`,
      { method: "GET" }
    )
      .then((response) => response.json())
      .then((data) => {
        setschemedata(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setschemedata([]);
        setFeedback({ type: "danger", text: "Unable to load schemes from server." });
        setLoading(false);
      });
  }

  function handlemoreinfo(Schemeid) {
    fetch(`http://localhost:8000/scheme/schemeinfo/${encodeURIComponent(Schemeid)}`, {
      method: "GET",
    })
      .then((response) => response.json())
      .then((data) => {
        if (data && data.status !== "error") {
          setmorebtntry(data);
          setShow(true);
        } else {
          setFeedback({ type: "danger", text: (data && data.error) || "Scheme details not found." });
        }
      })
      .catch(() => {
        setFeedback({ type: "danger", text: "Unable to load scheme details." });
      });
  }

  function handleApply(scheme) {
    if (!farmer || !farmer.Farmerid) return;
    fetch(
      `http://localhost:8000/farmer/applyforscheme/${encodeURIComponent(
        scheme.Schemeid
      )}/${encodeURIComponent(farmer.Farmerid)}`,
      { method: "POST" }
    )
      .then((response) => response.json())
      .then((data) => {
        if (data.status === "ok") {
          setFeedback({ type: "success", text: data.result || "Applied successfully." });
          getschemedata();
        } else {
          setFeedback({ type: "danger", text: data.error || "Unable to apply." });
        }
      })
      .catch(() => {
        setFeedback({ type: "danger", text: "Unable to submit scheme application." });
      });
  }

  const downloadpdf_more = () => {
    if (!morebtntry) return;
    const doc = new jsPDF();
    doc.text("Growfarm", 20, 10);
    doc.autoTable({
      theme: "grid",
      body: [
        { Maintitle: "Title", Details: morebtntry.Title || "" },
        { Maintitle: "Description", Details: morebtntry.Description || "" },
        { Maintitle: "Benefits", Details: morebtntry.Benefits || "" },
        { Maintitle: "How to Apply", Details: morebtntry.How || "" },
        { Maintitle: "More Information", Details: morebtntry.More || "" },
        { Maintitle: "Start Date", Details: morebtntry.Start ? Moment(morebtntry.Start).format("DD-MM-YYYY") : "" },
        { Maintitle: "Expired Date", Details: morebtntry.Expired ? Moment(morebtntry.Expired).format("DD-MM-YYYY") : "" },
        { Maintitle: "Category", Details: Array.isArray(morebtntry.Category) ? morebtntry.Category.join(", ") : "" },
        { Maintitle: "Type", Details: Array.isArray(morebtntry.Farmertype) ? morebtntry.Farmertype.join(", ") : "" },
      ],
      columns: [
        { header: "Title", dataKey: "Maintitle" },
        { header: "Details", dataKey: "Details" },
      ],
    });
    doc.save("scheme-details.pdf");
  };

  if (!farmer) {
    return (
      <div style={{ marginTop: "40px" }}>
        <h2>Login Required</h2>
      </div>
    );
  }

  return (
    <>
      <h5>
        Beneficiary schemes for{" "}
        <span style={{ color: "green" }}>{farmer.Name}.</span>
      </h5>

      {feedback ? (
        <Alert
          variant={feedback.type}
          dismissible
          onClose={() => setFeedback(null)}
          className="mt-2"
        >
          {feedback.text}
        </Alert>
      ) : null}

      <div className="F_Schemes_Table_Wrap">
        <Table striped bordered hover className="F_Schemes_Table">
          <thead>
            <tr>
              <th>No.</th>
              <th>Scheme Title</th>
              <th>Last Date</th>
              <th>More Info</th>
              <th>Apply</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center" }}>
                  Loading schemes...
                </td>
              </tr>
            ) : schemedata.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center" }}>
                  No schemes available
                </td>
              </tr>
            ) : (
              schemedata.map((scheme, idx) => (
                <tr key={scheme.Schemeid || idx}>
                  <td>{idx + 1}</td>
                  <td>{scheme.Title}</td>
                  <td>
                    {scheme.Expired
                      ? Moment(scheme.Expired).format("DD-MM-YYYY")
                      : "N/A"}
                  </td>
                  <td>
                    <Button
                      variant="info"
                      onClick={() => handlemoreinfo(scheme.Schemeid)}
                    >
                      More Info
                    </Button>
                  </td>
                  <td>
                    <Button
                      variant="success"
                      onClick={() => handleApply(scheme)}
                    >
                      Apply
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </div>

      {show && morebtntry ? (
        <Modal
          show={show}
          backdrop="static"
          keyboard={true}
          size="xl"
          onHide={() => setShow(false)}
          aria-labelledby="scheme-info-modal-title"
        >
          <Modal.Header closeButton>
            <Modal.Title id="scheme-info-modal-title">
              Scheme Information
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <table id="F_model_Table">
              <tbody>
                <tr>
                  <th>Title</th>
                  <td>{morebtntry.Title}</td>
                </tr>
                <tr>
                  <th>Description</th>
                  <td>{morebtntry.Description}</td>
                </tr>
                <tr>
                  <th>Benefits</th>
                  <td>{morebtntry.Benefits}</td>
                </tr>
                <tr>
                  <th>For More Information</th>
                  <td>{morebtntry.How}</td>
                </tr>
                <tr>
                  <th>Start Date</th>
                  <td>
                    {morebtntry.Start
                      ? Moment(morebtntry.Start).format("DD-MM-YYYY")
                      : "N/A"}
                  </td>
                </tr>
                <tr>
                  <th>Expire Date</th>
                  <td>
                    {morebtntry.Expired
                      ? Moment(morebtntry.Expired).format("DD-MM-YYYY")
                      : "N/A"}
                  </td>
                </tr>
                <tr>
                  <th>Eligible Category</th>
                  <td>
                    {Array.isArray(morebtntry.Category)
                      ? morebtntry.Category.join(" , ")
                      : "N/A"}
                  </td>
                </tr>
                <tr>
                  <th>Eligible Farmer Type</th>
                  <td>
                    {Array.isArray(morebtntry.Farmertype)
                      ? morebtntry.Farmertype.join(" , ")
                      : "N/A"}
                  </td>
                </tr>
              </tbody>
            </table>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShow(false)}>
              Close
            </Button>
            <Button variant="primary" onClick={downloadpdf_more}>
              Download PDF
            </Button>
          </Modal.Footer>
        </Modal>
      ) : null}
    </>
  );
}
