import axios from "axios";
import React, { Component } from "react";
import { Alert, Button, Spinner } from "react-bootstrap";
import "./style.css";

const ML_API_BASE = "http://localhost:8001";

class DiseaseDetection extends Component {
  state = {
    selectedFile: null,
    Diseas: null,
    previewimg: null,
    data: false,
    loading: false,
    error: "",
  };

  componentWillUnmount() {
    if (this.state.previewimg) {
      URL.revokeObjectURL(this.state.previewimg);
    }
  }

  onFileChange = (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    if (this.state.previewimg) {
      URL.revokeObjectURL(this.state.previewimg);
    }

    if (!file.type.startsWith("image/")) {
      this.setState({
        selectedFile: null,
        previewimg: null,
        data: false,
        error: "Please select a valid image file (JPG, PNG, or WEBP).",
      });
      return;
    }

    this.setState({
      selectedFile: file,
      previewimg: URL.createObjectURL(file),
      data: false,
      error: "",
    });
  };

  onFileUpload = () => {
    if (!this.state.selectedFile) {
      this.setState({ error: "Please select a plant leaf image before uploading." });
      return;
    }

    const formData = new FormData();
    formData.append(
      "file",
      this.state.selectedFile,
      this.state.selectedFile.name
    );

    this.setState({ loading: true, error: "", data: false });

    axios
      .post(`${ML_API_BASE}/Crop_Diseas`, formData)
      .then((response) => {
        const result = response.data || {};
        if (result.error) {
          this.setState({
            loading: false,
            data: false,
            error: result.error,
          });
          return;
        }
        this.setState({
          Diseas: result,
          data: true,
          loading: false,
          error: "",
        });
      })
      .catch((err) => {
        console.error(err);
        let message =
          "Could not reach the ML disease detection service at http://localhost:8001. Please start the ML FastAPI server and try again.";
        if (err.response && err.response.data) {
          const detail =
            err.response.data.detail ||
            err.response.data.error ||
            JSON.stringify(err.response.data);
          message = `Disease detection failed (${err.response.status}): ${detail}`;
        }
        this.setState({
          loading: false,
          data: false,
          error: message,
        });
      });
  };

  render() {
    const { Diseas, data, loading, error, previewimg } = this.state;

    return (
      <div className="disease-page">
        <h3 className="disease-title">Disease Detection</h3>

        <div className="disease-upload-controls">
          <input
            type="file"
            accept="image/*"
            onChange={this.onFileChange}
            disabled={loading}
          />
          <Button
            variant="success"
            className="disease-upload-btn"
            onClick={this.onFileUpload}
            disabled={loading}
          >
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
                Analyzing...
              </>
            ) : (
              "Upload!"
            )}
          </Button>
        </div>

        {error ? (
          <Alert variant="danger" className="disease-error-alert" role="alert">
            {error}
          </Alert>
        ) : null}

        <div className="mainbox">
          {data && Diseas ? (
            <>
              <div className="Diseasedete">
                <img
                  src={previewimg}
                  alt="Plant leaf preview"
                  className="disease-preview-img"
                />
              </div>
              <div className="Diseasedete2">
                <table id="F_model_Table">
                  <tbody>
                    <tr>
                      <th>Crop Name</th>
                      <td>{Diseas.Crop || "N/A"}</td>
                    </tr>
                    <tr>
                      <th>Crop Disease</th>
                      <td>{Diseas.Diseas || "N/A"}</td>
                    </tr>
                    <tr>
                      <th>Cause &amp; Details</th>
                      <td>{Diseas.Cause || "N/A"}</td>
                    </tr>
                    <tr>
                      <th>Suggestions</th>
                      <td>
                        {Diseas.Sugession ||
                          Diseas["Steps & Suggestions"] ||
                          "N/A"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </div>
      </div>
    );
  }
}

export default DiseaseDetection;
