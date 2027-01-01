import React, { useState } from "react";
import axios from "axios";
import { Alert, Card, ProgressBar, Spinner } from "react-bootstrap";
import ReactApexChart from "react-apexcharts";
import Button from "react-bootstrap/Button";
import { Container, Col, Row } from "reactstrap";
import "./style.css";

const ML_API_BASE = "http://localhost:8001";

function formatPercent(prob) {
  const value = Number(prob) * 100;
  if (!Number.isFinite(value)) return "0.0%";
  return `${value.toFixed(1)}%`;
}

export default function Croprek() {
  const auth = localStorage.getItem("user");
  const [top5datacrop0, setTop5data0] = useState([]);
  const [Cropfert, setCropfert] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [City, setCity] = useState(() => {
    try {
      return auth ? JSON.parse(auth).Taluka || "" : "";
    } catch {
      return "";
    }
  });
  const [Nitrogen, setNitrogen] = useState("85");
  const [Phosphorus, setPhosphorus] = useState("70");
  const [Potassium, setPotassium] = useState("60");
  const [Ph, setPh] = useState("6");
  const [Rain, setRain] = useState("90");
  const [shownCrop, setshownCrop] = useState(null);
  const [showntop5, setshowntop5] = useState(false);
  const [submittedValues, setSubmittedValues] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const validateInputs = () => {
    const errors = {};
    if (!City.trim()) {
      errors.City = "City is required.";
    }

    const checkNonNegative = (key, label, raw) => {
      const trimmed = String(raw).trim();
      if (trimmed === "") {
        errors[key] = `${label} is required.`;
        return;
      }
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num < 0) {
        errors[key] = `${label} must be 0 or greater.`;
      }
    };

    checkNonNegative("Nitrogen", "Nitrogen", Nitrogen);
    checkNonNegative("Phosphorus", "Phosphorus", Phosphorus);
    checkNonNegative("Potassium", "Potassium", Potassium);
    checkNonNegative("Rain", "Rainfall", Rain);

    const phTrimmed = String(Ph).trim();
    if (phTrimmed === "") {
      errors.Ph = "pH value is required.";
    } else {
      const phNum = Number(phTrimmed);
      if (!Number.isFinite(phNum) || phNum < 0 || phNum > 14) {
        errors.Ph = "pH must be between 0 and 14.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleShow = (crop) => {
    setshownCrop(crop);
    setCropfert(crop.Fert || "");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!validateInputs()) {
      return;
    }

    const nVal = Number(Nitrogen);
    const pVal = Number(Phosphorus);
    const kVal = Number(Potassium);
    const phVal = Number(Ph);
    const rainVal = Number(Rain);
    const cityVal = City.trim();

    setLoading(true);
    setshowntop5(false);
    setshownCrop(null);
    setTop5data0([]);

    axios
      .get(
        `${ML_API_BASE}/Crop_Recommandation/${encodeURIComponent(
          cityVal
        )}/${Math.round(nVal)}/${Math.round(pVal)}/${Math.round(
          kVal
        )}/${phVal}/${rainVal}`
      )
      .then((res) => {
        const payload = res.data;
        if (payload && !Array.isArray(payload) && payload.error) {
          setError(payload.error);
          setTop5data0([]);
          setshowntop5(false);
          setLoading(false);
          return;
        }
        const crops = Array.isArray(payload)
          ? payload
          : payload && Array.isArray(payload.Top)
          ? payload.Top
          : [];

        if (crops.length === 0) {
          setError("No crop recommendations were returned by the ML API.");
          setTop5data0([]);
          setshowntop5(false);
          setLoading(false);
          return;
        }

        setSubmittedValues({
          City: cityVal,
          Nitrogen: nVal,
          Phosphorus: pVal,
          Potassium: kVal,
          Ph: phVal,
          Rain: rainVal,
        });
        setTop5data0(crops);
        setCropfert(crops[0].Fert || "");
        setshowntop5(true);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        let msg =
          "Could not reach the ML crop recommendation service at http://localhost:8001. Please start the ML FastAPI server and try again.";
        if (err.response && err.response.data) {
          const detail =
            err.response.data.detail ||
            err.response.data.error ||
            JSON.stringify(err.response.data);
          msg = `Crop recommendation failed (${err.response.status}): ${detail}`;
        }
        setError(msg);
        setTop5data0([]);
        setshowntop5(false);
        setLoading(false);
      });
  };

  if (!auth) {
    return (
      <div style={{ marginTop: "150px" }}>
        <h2>Login Required</h2>
      </div>
    );
  }

  const chartSeries = top5datacrop0.map((i) =>
    Number((Number(i.Prob || 0) * 100).toFixed(2))
  );
  const chartLabels = top5datacrop0.map((i) => String(i.Crop || "Unknown"));
  const topCrop = top5datacrop0.length > 0 ? top5datacrop0[0] : null;
  const activeVals = submittedValues || {
    City,
    Nitrogen: Number(Nitrogen) || 0,
    Phosphorus: Number(Phosphorus) || 0,
    Potassium: Number(Potassium) || 0,
    Ph: Number(Ph) || 0,
    Rain: Number(Rain) || 0,
  };

  return (
    <div className="crop-page">
      <div className="auth-innerCropre">
        <h2 style={{ textAlign: "center", marginBottom: "20px" }}>
          Crop Recommendation
        </h2>
        <form onSubmit={handleSubmit} noValidate>
          <div className="crop-form-grid">
            <div className="CompdivCropre">
              <label>City</label>
              <input
                type="text"
                className={`form-control${fieldErrors.City ? " crop-input-error" : ""}`}
                placeholder="Enter Your City"
                value={City}
                onChange={(event) => {
                  setCity(event.target.value);
                  if (fieldErrors.City) {
                    setFieldErrors((prev) => ({ ...prev, City: "" }));
                  }
                }}
              />
              {fieldErrors.City ? (
                <small className="crop-error-text">{fieldErrors.City}</small>
              ) : null}
            </div>

            <div className="CompdivCropre">
              <label>Nitrogen (N)</label>
              <input
                type="number"
                min="0"
                step="any"
                className={`form-control${
                  fieldErrors.Nitrogen ? " crop-input-error" : ""
                }`}
                placeholder="Proportion of Nitrogen"
                value={Nitrogen}
                onChange={(event) => {
                  setNitrogen(event.target.value);
                  if (fieldErrors.Nitrogen) {
                    setFieldErrors((prev) => ({ ...prev, Nitrogen: "" }));
                  }
                }}
              />
              {fieldErrors.Nitrogen ? (
                <small className="crop-error-text">{fieldErrors.Nitrogen}</small>
              ) : null}
            </div>

            <div className="CompdivCropre">
              <label>Phosphorus (P)</label>
              <input
                type="number"
                min="0"
                step="any"
                className={`form-control${
                  fieldErrors.Phosphorus ? " crop-input-error" : ""
                }`}
                placeholder="Proportion of Phosphorus"
                value={Phosphorus}
                onChange={(event) => {
                  setPhosphorus(event.target.value);
                  if (fieldErrors.Phosphorus) {
                    setFieldErrors((prev) => ({ ...prev, Phosphorus: "" }));
                  }
                }}
              />
              {fieldErrors.Phosphorus ? (
                <small className="crop-error-text">
                  {fieldErrors.Phosphorus}
                </small>
              ) : null}
            </div>

            <div className="CompdivCropre">
              <label>Potassium (K)</label>
              <input
                type="number"
                min="0"
                step="any"
                className={`form-control${
                  fieldErrors.Potassium ? " crop-input-error" : ""
                }`}
                placeholder="Proportion of Potassium"
                value={Potassium}
                onChange={(event) => {
                  setPotassium(event.target.value);
                  if (fieldErrors.Potassium) {
                    setFieldErrors((prev) => ({ ...prev, Potassium: "" }));
                  }
                }}
              />
              {fieldErrors.Potassium ? (
                <small className="crop-error-text">
                  {fieldErrors.Potassium}
                </small>
              ) : null}
            </div>

            <div className="CompdivCropre">
              <label>pH (0 - 14)</label>
              <input
                type="number"
                min="0"
                max="14"
                step="any"
                className={`form-control${fieldErrors.Ph ? " crop-input-error" : ""}`}
                placeholder="pH value (0-14)"
                value={Ph}
                onChange={(event) => {
                  setPh(event.target.value);
                  if (fieldErrors.Ph) {
                    setFieldErrors((prev) => ({ ...prev, Ph: "" }));
                  }
                }}
              />
              {fieldErrors.Ph ? (
                <small className="crop-error-text">{fieldErrors.Ph}</small>
              ) : null}
            </div>

            <div className="CompdivCropre">
              <label>Rainfall (mm)</label>
              <input
                type="number"
                min="0"
                step="any"
                className={`form-control${fieldErrors.Rain ? " crop-input-error" : ""}`}
                placeholder="Rain level"
                value={Rain}
                onChange={(event) => {
                  setRain(event.target.value);
                  if (fieldErrors.Rain) {
                    setFieldErrors((prev) => ({ ...prev, Rain: "" }));
                  }
                }}
              />
              {fieldErrors.Rain ? (
                <small className="crop-error-text">{fieldErrors.Rain}</small>
              ) : null}
            </div>
          </div>

          <div className="crop-submit-wrap">
            <Button variant="success" type="submit" id="CR_btn" disabled={loading}>
              {loading ? (
                <>
                  <Spinner
                    as="span"
                    animation="border"
                    size="sm"
                    role="status"
                    aria-hidden="true"
                    className="me-2"
                  />
                  Loading...
                </>
              ) : (
                "Submit"
              )}
            </Button>
          </div>
        </form>

        {error ? (
          <Alert variant="danger" className="mt-3 mb-0 text-start" role="alert">
            {error}
          </Alert>
        ) : null}
      </div>

      {showntop5 && topCrop ? (
        <div className="auth-innerCropretop5">
          <Container fluid className="contant-container">
            <div className="crop-summary-box">
              <h5 className="crop-top-banner">
                Recommended Crop:{" "}
                <span style={{ color: "green", textTransform: "capitalize" }}>
                  {topCrop.Crop}
                </span>{" "}
                ({formatPercent(topCrop.Prob)})
              </h5>
              <p className="crop-summary-text">
                <span style={{ color: "green", fontWeight: 600 }}>Five</span>{" "}
                most suitable crops for{" "}
                <b style={{ color: "green" }}>{activeVals.City}</b> with
                nitrogen <b style={{ color: "green" }}>{activeVals.Nitrogen}</b>,
                phosphorus{" "}
                <b style={{ color: "green" }}>{activeVals.Phosphorus}</b>,
                potassium{" "}
                <b style={{ color: "green" }}>{activeVals.Potassium}</b>, pH{" "}
                <b style={{ color: "green" }}>{activeVals.Ph}</b>, and rainfall{" "}
                <b style={{ color: "green" }}>{activeVals.Rain}</b> mm.
              </p>
            </div>

            <Row className="g-4 justify-content-center">
              {top5datacrop0.map((crop, idx) => {
                const percent = Number((Number(crop.Prob || 0) * 100).toFixed(1));
                return (
                  <Col xs={12} sm={6} lg={4} xl={2} key={`${crop.Crop}-${idx}`} className="crop-card-col">
                    <Card className="crop-result-card h-100">
                      <Card.Img
                        variant="top"
                        src={`/crop_image/${String(crop.Crop || "").toLowerCase()}.jpg`}
                        alt={crop.Crop}
                        onError={(ev) => {
                          ev.currentTarget.style.display = "none";
                        }}
                      />
                      <Card.Body className="d-flex flex-column">
                        <Card.Title style={{ textTransform: "capitalize" }}>
                          <h6>#{idx + 1}</h6>
                          {crop.Crop}
                        </Card.Title>
                        <Card.Text
                          style={{ fontWeight: "bold", textAlign: "center" }}
                        >
                          Success Chances
                        </Card.Text>
                        <ProgressBar
                          animated
                          now={percent}
                          max={100}
                          label={`${percent.toFixed(1)}%`}
                          className="mb-3"
                        />
                        <Button
                          variant="primary"
                          className="mt-auto"
                          onClick={() => handleShow(crop)}
                        >
                          Get Info
                        </Button>
                      </Card.Body>
                    </Card>
                  </Col>
                );
              })}
            </Row>
          </Container>
        </div>
      ) : null}

      {shownCrop ? (
        <div className="auth-innerCropretop5">
          <h5 style={{ fontSize: "22px", marginBottom: "20px", overflowWrap: "break-word" }}>
            Soil and Weather Analysis of{" "}
            <b style={{ color: "green", textTransform: "capitalize" }}>
              {shownCrop.Crop}
            </b>
          </h5>
          <Container fluid className="contant-container">
            <Row className="g-4">
              <Col xs={12} lg={6}>
                <div className="chart-card">
                  <ReactApexChart
                    options={{
                      chart: {
                        type: "bar",
                        toolbar: { show: false },
                      },
                      title: {
                        text: "Soil Analysis",
                      },
                      plotOptions: {
                        bar: {
                          horizontal: false,
                          columnWidth: "55%",
                          dataLabels: {
                            position: "top",
                          },
                        },
                      },
                      dataLabels: {
                        enabled: true,
                        offsetY: -18,
                        style: {
                          fontSize: "11px",
                          colors: ["#222222"],
                        },
                      },
                      stroke: {
                        show: true,
                        width: 1,
                        colors: ["#fff"],
                      },
                      tooltip: {
                        shared: true,
                        intersect: false,
                      },
                      xaxis: {
                        categories: ["Nitrogen", "Phosphorus", "Potassium", "pH"],
                      },
                    }}
                    series={[
                      {
                        name: "Current",
                        data: [
                          Number(activeVals.Nitrogen),
                          Number(activeVals.Phosphorus),
                          Number(activeVals.Potassium),
                          Number(activeVals.Ph),
                        ],
                      },
                      {
                        name: "Required",
                        data: [
                          Number(shownCrop.Requir_Nitro || 0),
                          Number(shownCrop.Require_Phosp || 0),
                          Number(shownCrop.Require_cal || 0),
                          Number(shownCrop.Requir_Ph || 0),
                        ],
                      },
                    ]}
                    type="bar"
                    height={360}
                  />
                </div>
              </Col>
              <Col xs={12} lg={6}>
                <div className="chart-card">
                  <ReactApexChart
                    options={{
                      chart: {
                        type: "bar",
                        toolbar: { show: false },
                      },
                      title: {
                        text: "Weather Analysis",
                      },
                      plotOptions: {
                        bar: {
                          horizontal: false,
                          columnWidth: "55%",
                          dataLabels: {
                            position: "top",
                          },
                        },
                      },
                      dataLabels: {
                        enabled: true,
                        offsetY: -18,
                        style: {
                          fontSize: "11px",
                          colors: ["#222222"],
                        },
                      },
                      stroke: {
                        show: true,
                        width: 1,
                        colors: ["#fff"],
                      },
                      tooltip: {
                        shared: true,
                        intersect: false,
                      },
                      xaxis: {
                        categories: ["Rain (mm)", "Temperature (°C)", "Humidity (%)"],
                      },
                    }}
                    series={[
                      {
                        name: "Current",
                        data: [
                          Number(activeVals.Rain),
                          Math.trunc(Number(shownCrop.User_temp || 0)),
                          Math.trunc(Number(shownCrop.User_humidity || 0)),
                        ],
                      },
                      {
                        name: "Required",
                        data: [
                          Math.trunc(Number(shownCrop.Require_rain || 0)),
                          Math.trunc(Number(shownCrop.Require_temp || 0)),
                          Math.trunc(Number(shownCrop.Require_humidity || 0)),
                        ],
                      },
                    ]}
                    type="bar"
                    height={360}
                  />
                </div>
              </Col>
            </Row>
          </Container>
          <div className="crop-fert-box">
            <h6>Fertilizer Suggestions</h6>
            <p>{Cropfert || "No fertilizer suggestion available."}</p>
          </div>
        </div>
      ) : null}

      {showntop5 && chartSeries.length > 0 ? (
        <div className="auth-innerCroprepie">
          <Container fluid className="contant-container">
            <Row className="align-items-center g-3">
              <Col xs={12} md={4}>
                <h2 className="pie-heading">Pie Chart of Success</h2>
              </Col>
              <Col xs={12} md={8}>
                <div className="chat1pie">
                  <ReactApexChart
                    key={chartLabels.join("|")}
                    options={{
                      chart: {
                        type: "pie",
                      },
                      labels: chartLabels,
                      legend: {
                        position: "bottom",
                      },
                      dataLabels: {
                        enabled: true,
                        formatter: (val) => `${Number(val).toFixed(1)}%`,
                      },
                      tooltip: {
                        y: {
                          formatter: (val) => `${Number(val).toFixed(2)}%`,
                        },
                      },
                      responsive: [
                        {
                          breakpoint: 576,
                          options: {
                            chart: {
                              height: 280,
                            },
                            legend: {
                              position: "bottom",
                            },
                          },
                        },
                      ],
                    }}
                    series={chartSeries}
                    type="pie"
                    height={340}
                  />
                </div>
              </Col>
            </Row>
          </Container>
        </div>
      ) : null}
    </div>
  );
}
