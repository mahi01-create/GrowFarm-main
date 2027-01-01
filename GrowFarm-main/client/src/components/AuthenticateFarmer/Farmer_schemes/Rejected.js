import React, { useEffect, useState } from "react";
import { Button, Modal, Table } from "react-bootstrap";
import Moment from "moment";
import "./SchemesMain.css";

function getFarmerFromStorage() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function Rejected() {
  const [schemedata, setschemedata] = useState([]);
  const [morebtntry, setmorebtntry] = useState(null);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const farmer = getFarmerFromStorage();

  useEffect(() => {
    if (!farmer) return;
    getschemedata();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function getschemedata() {
    if (!farmer || !farmer.Farmerid) return;
    setLoading(true);
    fetch(
      `http://localhost:8000/farmer/rejectedapplications/${encodeURIComponent(
        farmer.Farmerid
      )}`,
      { method: "GET" }
    )
      .then((response) => response.json())
      .then((data) => {
        setschemedata(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => {
        setschemedata([]);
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
        }
      });
  }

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
        Rejected schemes for <span style={{ color: "green" }}>{farmer.Name}.</span>
      </h5>
      <div className="F_Schemes_Table_Wrap">
        <Table striped bordered hover className="F_Schemes_Table">
          <thead>
            <tr>
              <th>No.</th>
              <th>Scheme Title</th>
              <th>Applied Date</th>
              <th>Reject Date</th>
              <th>Last Date</th>
              <th>More Info</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: "center" }}>
                  Loading rejected schemes...
                </td>
              </tr>
            ) : schemedata.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: "center" }}>
                  No rejected schemes found
                </td>
              </tr>
            ) : (
              schemedata.map((scheme, idx) => (
                <tr key={scheme.Schemeid || idx}>
                  <td>{idx + 1}</td>
                  <td>{scheme.Title}</td>
                  <td>
                    {scheme.Applieddate
                      ? Moment(scheme.Applieddate).format("DD-MM-YYYY")
                      : "N/A"}
                  </td>
                  <td>
                    {scheme.Reponcedate && Moment(scheme.Reponcedate).isValid()
                      ? Moment(scheme.Reponcedate).format("DD-MM-YYYY")
                      : scheme.Reponcedate || "N/A"}
                  </td>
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
          aria-labelledby="rejected-scheme-modal-title"
        >
          <Modal.Header closeButton>
            <Modal.Title id="rejected-scheme-modal-title">
              {morebtntry.Title}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p><strong>Scheme ID:</strong> {morebtntry.Schemeid}</p>
            <p><strong>Description:</strong> {morebtntry.Description}</p>
            <p><strong>Benefits:</strong> {morebtntry.Benefits}</p>
            <p><strong>How to Apply:</strong> {morebtntry.How}</p>
            <p><strong>More Info:</strong> {morebtntry.More}</p>
            <p>
              <strong>Start Date:</strong>{" "}
              {morebtntry.Start ? Moment(morebtntry.Start).format("DD-MM-YYYY") : "N/A"}
            </p>
            <p>
              <strong>Expired Date:</strong>{" "}
              {morebtntry.Expired ? Moment(morebtntry.Expired).format("DD-MM-YYYY") : "N/A"}
            </p>
            <p>
              <strong>Category:</strong>{" "}
              {Array.isArray(morebtntry.Category) ? morebtntry.Category.join(", ") : "N/A"}
            </p>
            <p>
              <strong>Farmer Type:</strong>{" "}
              {Array.isArray(morebtntry.Farmertype) ? morebtntry.Farmertype.join(", ") : "N/A"}
            </p>
          </Modal.Body>
        </Modal>
      ) : null}
    </>
  );
}
