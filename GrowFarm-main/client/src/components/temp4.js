import React, { useState } from "react";
import "./style.css";

function Croprek() {
  const auth = localStorage.getItem("user");
  const [selectedFile, setSelectedFile] = useState(null);

  const fileChangeHandler = (e) => {
    setSelectedFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append("file", selectedFile, selectedFile.name);

    try {
      const response = await fetch("http://127.0.0.1:8001/Crop_Diseas", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      console.log(data);
    } catch (err) {
      console.error(err);
    }
  };

  return auth ? (
    <div style={{ marginTop: "100px" }}>
      <h2>Disease Prediction</h2>
      <form onSubmit={handleSubmit}>
        <fieldset>
          <input
            onChange={fileChangeHandler}
            name="image"
            type="file"
            accept=".jpeg, .png, .jpg"
          />
        </fieldset>
        <button type="submit">Upload</button>
      </form>
    </div>
  ) : (
    <div>
      <h2>Login Required</h2>
    </div>
  );
}

export default Croprek;
