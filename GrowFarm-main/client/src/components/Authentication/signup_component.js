import React, { Component } from "react";
import { sha256 } from "js-sha256";
import "./signup.css";
import app from "./firebase_config";
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from "firebase/auth";
import Select from "react-select";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import { async } from "@firebase/util";
import Alert from "react-bootstrap/Alert";

let otpglobalMob = 0;
let otpglobal = 0;
let newMobilenum = 0;
let Districtss = "";
const auth = getAuth(app);

export default class SignUp extends Component {
  constructor(props) {
    super(props);
    this.state = {
      Districtdata: [],
      Talukadata: [],
      show: false,
      show2: false,
      show3: false,
      Name: "",
      Lastname: "",
      Mobilenum: "",
      Adharnum: "",
      Email: "",
      Password: "",
      Gender: "",
      Category: "",
      Physical_handicap: "",
      Qualification: "",
      Dateofbirth: "",
      Rationcardcategory: "",
      Rationcardnum: "",
      State: "Gujarat",
      District: "",
      Districtsdata: "",
      Taluka: "",
      Village: "",
      Address: "",
      Contract_Farming: "No",
      Pincode: "",
      Bankname: "",
      IFSC: "",
      Accountnum: "",
      ConfirmAccountnum: "",
      Confirmpass: "",
      errors: {},
      validationErrorList: [],
      showValidationModal: false,
      firstInvalidField: null,
      verifyButton: true,
      verifyButtonAdharnum: true,
      verifyButtonemail: true,
      verifyOtp: false,
      verifyOtpAdharbtn: false,
      verifyemailOtp: false,
      otp: "",
      emailotp: "",
      Adharotp: "",
      verified: true,
      verifiedAdhar: false,
      verifiedemail: false,
      alertbox: false, //otp sended
      alertboxAdhar: false, //otp sended
      alertboxemailotp: false, //otp sended
      alertbox2: false, //Enter 10 digit Number
      alertbox2Adhar: false, //Enter 12 digit Adhar Number
      alertbox3: false, //Passwords are Not match
      alertbox4: false, //Passwords Not Strong
      alertboxinvalidotp: false, // invalid otp
    };

    this.handleSubmit = this.handleSubmit.bind(this);
    this.onSignInSubmit = this.onSignInSubmit.bind(this);
    this.onAdharnumSubmit = this.onAdharnumSubmit.bind(this);
    this.verifyCodeMob = this.verifyCodeMob.bind(this);
    this.verifyCode2Adhar = this.verifyCode2Adhar.bind(this);
    this.handleDistrict = this.handleDistrict.bind(this);

    // Using Backend otp method
    // this.VerifyMob = this.VerifyMob.bind(this);
    // this.verifyCode = this.verifyCode.bind(this);
  }

  handleClose = () => {
    this.setState({
      show: false,
      show2: false,
      show3: false,
    });
  };

  onSignInSubmit(e) {
    e.preventDefault();
    const { Mobilenum } = this.state;
    console.log(Mobilenum);

    fetch(`http://localhost:8000/farmer/mobilenumverify/${Mobilenum}`, {
      method: "get",
    })
      .then((res) => res.json())
      .then((data) => {
        this.setState({
          show: true,
          alertbox: true, //Otp sended
          verifyOtp: true, //otp Input field
        });
        console.log(data, "VOTP");
        otpglobalMob = data.OTP;
        console.log(otpglobalMob, "newvk");
      });
  }

  verifyCodeMob() {
    const otp = this.state.otp;
    console.log(otp);
    console.log("try", this.state.otp);
    if (otpglobalMob == otp) {
      this.setState({
        verified: true,
        verifyOtp: false,
        alertbox: false,
        show: false,
      });
    } else {
      this.setState({
        alertboxinvalidotp: true,
      });
    }
  }

  onCaptchaVerifyAdharnum() {
    window.recaptchaVerifier = new RecaptchaVerifier(
      "recaptcha-container",
      {
        size: "invisible",
        callback: (response) => {
          this.onAdharnumSubmit();
        },
        "expired-callback": () => {
          // Response expired. Ask user to solve reCAPTCHA again.
          // ...
        },
      },
      auth
    );
  }

  onAdharnumSubmitotp() {
    this.onCaptchaVerifyAdharnum();
    const phoneNumber = "+91" + newMobilenum;
    console.log(newMobilenum, "heeyyy");
    const appVerifier = window.recaptchaVerifier;
    signInWithPhoneNumber(auth, phoneNumber, appVerifier)
      .then((confirmationResult) => {
        console.log(newMobilenum, "lallala");
        // SMS sent. Prompt user to type the code from the message, then sign the
        // user in with confirmationResult.confirm(code).
        window.confirmationResult = confirmationResult;
        this.setState({
          alertboxAdhar: true, //Otp sended
          show3: true,
        });
        this.setState({ verifyOtpAdharbtn: true });
        // ...
      })
      .catch((error) => {
        this.setState({
          alertbox5: true,
        });
      });
  }

  onAdharnumSubmit(e) {
    e.preventDefault();
    const { Adharnum } = this.state;
    console.log(Adharnum);
    fetch("http://localhost:8000/farmer/adhar", {
      method: "POST",
      crossDomain: true,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify({
        Adharnum,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        console.log(Adharnum, "Adharnum2");
        console.log(data, "adhardata");
        console.log(data.Mobilenum, "adhardata");
        newMobilenum = data.Mobilenum;
        console.log(newMobilenum);
        this.onAdharnumSubmitotp();
      });
  }

  onEmailSubmit(e) {
    e.preventDefault();
    const { Email } = this.state;
    console.log(Email);

    fetch(`http://localhost:8000/farmer/emailverify/${encodeURIComponent(Email)}`, {
      method: "get",
    })
      .then((res) => res.json())
      .then((data) => {
        this.setState({
          show2: true,
          alertboxemailotp: true, //Otp sended
          verifyemailOtp: true, //otp Input field
        });
        console.log(data, "emailOTP");
        otpglobal = data.otp;
        console.log(otpglobal, "newvk");
      });
  }

  verifyCode2Adhar() {
    window.confirmationResult
      .confirm(this.state.Adharotp)
      .then((result) => {
        // User signed in successfully.
        const user = result.user;
        console.log(user);
        this.setState({
          verifiedAdhar: true,
          verifyOtpAdharbtn: false,
          alertboxAdhar: false,
          show3: false,
        });
        // ...
      })
      .catch((error) => {
        this.setState({
          alertboxinvalidotp: true,
          alertboxAdhar: false,
        });
      });
  }

  verifyCodeEmail() {
    const emailotp = this.state.emailotp;
    console.log(emailotp);
    console.log("try", this.state.emailotp);
    if (otpglobal == emailotp) {
      this.setState({
        verifiedemail: true,
        verifyemailOtp: false,
        alertboxemailotp: false,
        show2: false,
      });
    } else {
      this.setState({
        alertboxinvalidotp: true,
      });
    }
  }

  clearFieldError(field) {
    if (this.state.errors && this.state.errors[field]) {
      this.setState((prevState) => {
        const nextErrors = { ...prevState.errors };
        delete nextErrors[field];
        return { errors: nextErrors };
      });
    }
  }

  getInputClass(field) {
    return `form-control${this.state.errors && this.state.errors[field] ? " field-error" : ""}`;
  }

  renderFieldError(field) {
    const msg = this.state.errors && this.state.errors[field];
    if (!msg) return null;
    return <p className="field-error-text">{msg}</p>;
  }

  validateForm() {
    const {
      Name,
      Gender,
      Category,
      Physical_handicap,
      Qualification,
      Dateofbirth,
      District,
      Taluka,
      Village,
      Pincode,
      Address,
      Bankname,
      IFSC,
      Accountnum,
      ConfirmAccountnum,
      Adharnum,
      Mobilenum,
      Email,
      Password,
      Confirmpass,
    } = this.state;

    const errors = {};
    const errorLabels = [];
    const addError = (key, label, message) => {
      errors[key] = message;
      errorLabels.push(label);
    };

    if (!Name.trim()) addError("Name", "Full Name", "Full name is required");
    if (!Gender) addError("Gender", "Gender", "Please select your gender");
    if (!Category) addError("Category", "Category", "Please select your category");
    if (!Physical_handicap) {
      addError("Physical_handicap", "Physical Handicap", "Please select disability status");
    }
    if (!Qualification) {
      addError("Qualification", "Qualification", "Please select your qualification");
    }
    if (!Dateofbirth) addError("Dateofbirth", "Date of Birth", "Date of birth is required");

    if (!District) addError("District", "District", "Please select your district");
    if (!Taluka) addError("Taluka", "Taluka", "Please select your taluka");
    if (!Village) addError("Village", "Village", "Please select your village");
    if (!Pincode.trim()) {
      addError("Pincode", "Pincode", "Pincode is required");
    } else if (!/^\d{6}$/.test(Pincode.trim())) {
      addError("Pincode", "Pincode (6 digits)", "Enter a valid 6-digit pincode");
    }
    if (!Address.trim()) addError("Address", "Farmer Address", "Address is required");

    if (!Bankname.trim()) addError("Bankname", "Bank Name", "Bank name is required");
    if (!IFSC.trim()) addError("IFSC", "IFSC Code", "IFSC code is required");
    if (!Accountnum.trim()) {
      addError("Accountnum", "Account Number", "Account number is required");
    }
    if (!ConfirmAccountnum.trim()) {
      addError("ConfirmAccountnum", "Confirm Account Number", "Please confirm account number");
    } else if (Accountnum.trim() && Accountnum.trim() !== ConfirmAccountnum.trim()) {
      addError("ConfirmAccountnum", "Confirm Account Number (mismatch)", "Account numbers do not match");
    }

    if (!Adharnum.trim()) {
      addError("Adharnum", "Aadhaar Card Number", "Aadhaar number is required");
    } else if (!/^\d{12}$/.test(Adharnum.trim())) {
      addError("Adharnum", "Aadhaar Card Number (12 digits)", "Enter a valid 12-digit Aadhaar number");
    }

    if (!Mobilenum.trim()) {
      addError("Mobilenum", "Mobile Number", "Mobile number is required");
    } else if (!/^\d{10}$/.test(Mobilenum.trim())) {
      addError("Mobilenum", "Mobile Number (10 digits)", "Enter a valid 10-digit mobile number");
    }

    if (!Email.trim()) {
      addError("Email", "Email", "Email is required");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(Email.trim())) {
      addError("Email", "Email (invalid format)", "Enter a valid email address");
    }

    const passwordRegex = /^(?=.*[0-9])(?=.*[!@#$%^&*])[a-zA-Z0-9!@#$%^&*]{7,15}$/;
    if (!Password) {
      addError("Password", "Create Password", "Password is required");
    } else if (!passwordRegex.test(Password)) {
      addError(
        "Password",
        "Create Password (7-15 chars, include number & special char)",
        "Use 7-15 chars with at least 1 number & 1 special character (!@#$%^&*)"
      );
    }

    if (!Confirmpass) {
      addError("Confirmpass", "Confirm Password", "Please confirm your password");
    } else if (Password && Password !== Confirmpass) {
      addError("Confirmpass", "Confirm Password (mismatch)", "Passwords do not match");
    }

    const firstInvalidField = Object.keys(errors)[0] || null;
    return { errors, errorLabels, firstInvalidField };
  }

  closeValidationModal = () => {
    const firstField = this.state.firstInvalidField;
    this.setState({ showValidationModal: false }, () => {
      if (firstField) {
        const el = document.querySelector(`[name="${firstField}"]`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.focus();
        }
      }
    });
  };

  handleSubmit(e) {
    e.preventDefault();
    const { errors, errorLabels, firstInvalidField } = this.validateForm();
    if (errorLabels.length > 0) {
      this.setState({
        errors,
        validationErrorList: errorLabels,
        showValidationModal: true,
        firstInvalidField,
        alertbox3: Boolean(errors.Confirmpass && this.state.Password !== this.state.Confirmpass),
        alertbox4: Boolean(errors.Password && this.state.Password),
      });
      return;
    }

    if (!this.state.verified) {
      this.setState({
        errors: { Mobilenum: "Please verify your mobile number" },
        validationErrorList: ["Mobile Number Verification"],
        showValidationModal: true,
        firstInvalidField: "Mobilenum",
      });
      return;
    }

    this.setState({
      errors: {},
      validationErrorList: [],
      showValidationModal: false,
      alertbox3: false,
      alertbox4: false,
    });

    const Password = sha256(this.state.Password);
    const {
      Name,
      Mobilenum,
      Email,
      Gender,
      Category,
      Physical_handicap,
      Qualification,
      Dateofbirth,
      Adharnum,
      Rationcardcategory,
      Rationcardnum,
      State,
      District,
      Taluka,
      Village,
      Contract_Farming,
      Address,
      Pincode,
      Bankname,
      IFSC,
      Accountnum,
    } = this.state;

    fetch("http://localhost:8000/farmer/farmersignup", {
      method: "POST",
      crossDomain: true,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify({
        Name,
        Password,
        Mobilenum,
        Email,
        Gender,
        Category,
        Qualification,
        Physical_handicap,
        Dateofbirth,
        Adharnum,
        Rationcardcategory,
        Rationcardnum,
        State,
        District,
        Taluka,
        Village,
        Contract_Farming,
        Pincode,
        Address,
        Bankname,
        IFSC,
        Accountnum,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.status === "ok") {
          console.log(data, "userRegister");
          window.location.href = "./aftersignup";
        } else {
          console.log(data, "userRegister");
          this.setState({
            validationErrorList: [data.error || "Unable to complete registration"],
            showValidationModal: true,
            firstInvalidField: null,
          });
        }
      })
      .catch((err) => {
        console.error(err);
        this.setState({
          validationErrorList: ["Could not reach the server. Please make sure the backend is running."],
          showValidationModal: true,
          firstInvalidField: null,
        });
      });
  }

  changeMobile(e) {
    this.clearFieldError("Mobilenum");
    this.setState({ Mobilenum: e.target.value }, function () {
      if (this.state.Mobilenum.length === 10) {
        this.setState({
          verifyButton: true,
          alertbox2: false,
        });
      } else if (
        this.state.Mobilenum.length < 10 ||
        this.state.Mobilenum.length > 10
      ) {
        this.setState({
          alertbox2: true,
          verifyButton: false,
        });
      }
    });
  }
  changeAdharnum(e) {
    this.clearFieldError("Adharnum");
    this.setState({ Adharnum: e.target.value }, function () {
      if (this.state.Adharnum.length === 12) {
        this.setState({
          verifyButtonAdharnum: true,
          alertbox2Adhar: false,
        });
      } else if (
        this.state.Adharnum.length < 12 ||
        this.state.Adharnum.length > 12
      ) {
        this.setState({
          alertbox2Adhar: true,
          verifyButtonAdharnum: false,
        });
      }
    });
  }
  changeEmail(e) {
    this.clearFieldError("Email");
    this.setState({ Email: e.target.value }, function () {
      this.setState({
        verifyButtonemail: true,
        alertbox2: false,
      });
    });
  }

  Password(e) {
    this.clearFieldError("Password");
    this.setState({ Password: e.target.value }, function () {
      if (
        this.state.Password.match(
          `^(?=.*[0-9])(?=.*[!@#$%^&*])[a-zA-Z0-9!@#$%^&*]{7,15}$`
        )
      ) {
        this.setState({
          alertbox4: false,
        });
      } else {
        this.setState({
          alertbox4: true,
        });
      }
    });
  }

  handleDistrict(e) {
    const district = e.target.value.trim();
    this.clearFieldError("District");
    this.setState({ District: district, Taluka: "", Village: "", Districtdata: [], Talukadata: [] }, async function () {
      if (!district) return;
      try {
        const response = await fetch(
          `http://localhost:8000/District/${this.state.District}`
        );
        const data = await response.json();
        console.log(data);
        this.setState({ Districtdata: Array.isArray(data) ? data : [] });
      } catch (err) {
        console.log(err);
      }
    });
  }
  handleTaluka(e) {
    const taluka = e.target.value.trim();
    this.clearFieldError("Taluka");
    this.setState({ Taluka: taluka, Village: "", Talukadata: [] }, async function () {
      if (!this.state.District || !taluka) return;
      try {
        const response = await fetch(
          `http://localhost:8000/District/${this.state.District}/${this.state.Taluka}`
        );
        const data = await response.json();
        console.log(data);
        this.setState({ Talukadata: Array.isArray(data) ? data : [] });
      } catch (err) {
        console.log(err);
      }
    });
  }

  // ContractYes(e){
  //   alert("lol")
  // }

  ContractYes(e) {
    this.setState({  Contract_Farming: e.target.value }, function () {
      if (this.state.Contract_Farming === "Yes") {
       window.alert("Your Some Personal Information will be Shere with Private Company ,are you Agree ?");
      }else {
      // alert("no")
      }
    });
  }

  render() {
    const { Districtdata } = this.state;
    const { Talukadata } = this.state;

    return (
      <div className="auth-wrapper_signup">
        <div className="auth-inner_signup">
          <form onSubmit={this.handleSubmit} noValidate>
            <h3 className="justtest" style={{fontFamily : "monospace"}}>Farmer Registration Form</h3>
            <div id="recaptcha-container"></div>
            <hr />
            <h5 className="Smaintitle">Personal Information</h5>
            <div className="FnameSignup">
              <label>Full name<span className="required-star">*</span></label>
              <input
                type="text"
                name="Name"
                className={this.getInputClass("Name")}
                placeholder="Enter your full name"
                onChange={(e) => {
                  this.clearFieldError("Name");
                  this.setState({ Name: e.target.value });
                }}
              />
              {this.renderFieldError("Name")}
            </div>
            <div className="Compdivsignup">
              <label>Gender<span className="required-star">*</span></label>
              <select
                name="Gender"
                value={this.state.Gender}
                className={this.getInputClass("Gender")}
                onChange={(e) => {
                  this.clearFieldError("Gender");
                  this.setState({ Gender: e.target.value });
                }}
              >
                <option value="">Select your gender</option>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
              {this.renderFieldError("Gender")}
            </div>
            <div className="Compdivsignup">
              <label>Category<span className="required-star">*</span></label>
              <select
                name="Category"
                value={this.state.Category}
                className={this.getInputClass("Category")}
                onChange={(e) => {
                  this.clearFieldError("Category");
                  this.setState({ Category: e.target.value });
                }}
              >
                <option value="">Select your Category</option>
                <option>GENERAL</option>
                <option>EWS</option>
                <option>OBC</option>
                <option>SC</option>
                <option>ST</option>
              </select>
              {this.renderFieldError("Category")}
            </div>
            <div className="Compdivsignup">
              <label>Physical handicap<span className="required-star">*</span></label>
              <select
                name="Physical_handicap"
                value={this.state.Physical_handicap}
                className={this.getInputClass("Physical_handicap")}
                onChange={(e) => {
                  this.clearFieldError("Physical_handicap");
                  this.setState({ Physical_handicap: e.target.value });
                }}
              >
                <option value="">Select disability</option>
                <option>Yes</option>
                <option>No</option>
              </select>
              {this.renderFieldError("Physical_handicap")}
            </div>
            <div className="Compdivsignup">
              <label>Qualification<span className="required-star">*</span></label>
              <select
                name="Qualification"
                value={this.state.Qualification}
                className={this.getInputClass("Qualification")}
                onChange={(e) => {
                  this.clearFieldError("Qualification");
                  this.setState({ Qualification: e.target.value });
                }}
              >
                <option value="">Select your Qualification</option>
                <option>Graduation</option>
                <option value={"HSC"}>Higher secondary (12th Passed)</option>
                <option value={"SSC"}>Secondary (10th Passed)</option>
                <option>Primary</option>
                <option>None</option>
              </select>
              {this.renderFieldError("Qualification")}
            </div>
            <div style={{ marginTop: "20px" }}>
              <div className="Compdivsignup">
                <label>Date Of Birth<span className="required-star">*</span></label>
                <input
                  type="date"
                  name="Dateofbirth"
                  className={this.getInputClass("Dateofbirth")}
                  onChange={(e) => {
                    this.clearFieldError("Dateofbirth");
                    this.setState({ Dateofbirth: e.target.value });
                  }}
                />
                {this.renderFieldError("Dateofbirth")}
              </div>

              <div className="Compdivsignup">
                <label> Ration Card Category </label>
                <select
                  name="Rationcardcategory"
                  value={this.state.Rationcardcategory}
                  className="form-control"
                  onChange={(e) =>
                    this.setState({ Rationcardcategory: e.target.value })
                  }
                >
                  <option value="">Select your RationCard Category </option>
                  <option value={"APL"}>Above Poverty Line (APL)</option>
                  <option value={"BPL"}>Below Poverty Line (BPL)</option>
                  <option value={"AY"}>Annapoorna Yojana (AY)</option>
                </select>
              </div>
              <div className="Compdivsignup">
                <label>Ration Card Number </label>
                <input
                  type="number"
                  className="form-control"
                  placeholder="1967-425-5901"
                  onChange={(e) =>
                    this.setState({ Rationcardnum: e.target.value })
                  }
                />
              </div>
            </div>
            <br />
            <hr />
            <h4 className="Smaintitle">Farm location and other details</h4>
            <div className="Compdivsignup">
              <label>State</label>
              <input
                type="text"
                className="form-control"
                placeholder="Gujarat"
                value={"Gujarat"}
                onChange={(e) => this.setState({ State: e.target.value })}
                disabled
              />
            </div>
            <div className="Compdivsignup">
              <label>District<span className="required-star">*</span></label>
              <select
                name="District"
                value={this.state.District}
                className={this.getInputClass("District")}
                onChange={(e) => this.handleDistrict(e)}
              >
                <option value="">Select your District</option>
                <option value="Kachchh">Kachchh</option>
                <option value="Banas Kantha">Banas Kantha</option>
                <option value="Patan">Patan</option>
                <option value="Mehesana">Mehesana</option>
                <option value="Sabar Kantha">Sabar Kantha</option>
                <option value="Gandhinagar">Gandhinagar</option>
                <option value="Ahmedabad">Ahmedabad</option>
                <option value="Surendranagar">Surendranagar</option>
                <option value="Rajkot">Rajkot</option>
                <option value="Jamnagar">Jamnagar</option>
                <option value="Porbandar">Porbandar</option>
                <option value="Junagadh">Junagadh</option>
                <option value="Amreli">Amreli</option>
                <option value="Bhavnagar">Bhavnagar</option>
                <option value="Anand">Anand</option>
                <option value="Kheda">Kheda</option>
                <option value="Panch Mahals">Panch Mahals</option>
                <option value="Dohad">Dohad</option>
                <option value="Vadodara">Vadodara</option>
                <option value="Narmada">Narmada</option>
                <option value="Bharuch">Bharuch</option>
                <option value="The Dangs">The Dangs</option>
                <option value="Navsari">Navsari</option>
                <option value="Valsad">Valsad</option>
                <option value="Surat">Surat</option>
                <option value="Tapi">Tapi</option>
              </select>
              {this.renderFieldError("District")}
            </div>
            <div className="Compdivsignup">
              <label>Taluka<span className="required-star">*</span></label>

              <select
                name="Taluka"
                value={this.state.Taluka}
                className={this.getInputClass("Taluka")}
                onChange={(e) => this.handleTaluka(e)}
              >
                <option value="">Select Taluka</option>
                {Districtdata.map((getst) => {
                  return <option key={getst} value={getst}>{getst}</option>;
                })}
              </select>
              {this.renderFieldError("Taluka")}
            </div>
            <div className="Compdivsignup">
              <label>Village<span className="required-star">*</span></label>

              <select
                name="Village"
                value={this.state.Village}
                className={this.getInputClass("Village")}
                onChange={(e) => {
                  this.clearFieldError("Village");
                  this.setState({ Village: e.target.value });
                }}
              >
                <option value="">Select Village</option>
                {Talukadata.map((getst) => {
                  return <option key={getst} value={getst}>{getst}</option>;
                })}
              </select>
              {this.renderFieldError("Village")}
            </div>
            <div className="Compdivsignup">
              <label>Pincode<span className="required-star">*</span></label>
              <input
                type="text"
                name="Pincode"
                className={this.getInputClass("Pincode")}
                placeholder="Enter Your Pincode"
                onChange={(e) => {
                  this.clearFieldError("Pincode");
                  this.setState({ Pincode: e.target.value });
                }}
              />
              {this.renderFieldError("Pincode")}
            </div>


            <div className="Compdivsignuptextarea">
              <label>Farmer Address<span className="required-star">*</span></label>
              <textarea
                name="Address"
                className={this.getInputClass("Address")}
                placeholder="Full Address"
                onChange={(e) => {
                  this.clearFieldError("Address");
                  this.setState({ Address: e.target.value });
                }}
              />
              {this.renderFieldError("Address")}
            </div>
           
            <br />
            <br />
            <hr />

            <h4 className="Smaintitle">Bank Details</h4>

            <div className="Compdivsignup">
              <label>Bank Name<span className="required-star">*</span></label>
              <input
                type="text"
                name="Bankname"
                className={this.getInputClass("Bankname")}
                placeholder="Enter Bank Name"
                onChange={(e) => {
                  this.clearFieldError("Bankname");
                  this.setState({ Bankname: e.target.value });
                }}
              />
              {this.renderFieldError("Bankname")}
            </div>
            <div className="Compdivsignup">
              <label>IFSC Code<span className="required-star">*</span></label>
              <input
                type="text"
                name="IFSC"
                className={this.getInputClass("IFSC")}
                placeholder="Enter IFSC code"
                onChange={(e) => {
                  this.clearFieldError("IFSC");
                  this.setState({ IFSC: e.target.value });
                }}
              />
              {this.renderFieldError("IFSC")}
            </div>
            <div className="Compdivsignup">
              <label>Account Number<span className="required-star">*</span></label>
              <input
                type="text"
                name="Accountnum"
                className={this.getInputClass("Accountnum")}
                placeholder="Enter Account Number"
                onChange={(e) => {
                  this.clearFieldError("Accountnum");
                  this.setState({ Accountnum: e.target.value });
                }}
              />
              {this.renderFieldError("Accountnum")}
            </div>
            <div className="Compdivsignup">
              <label>Confirm Account Number<span className="required-star">*</span></label>
              <input
                type="text"
                name="ConfirmAccountnum"
                className={this.getInputClass("ConfirmAccountnum")}
                placeholder="Confirm Account Number"
                onChange={(e) => {
                  this.clearFieldError("ConfirmAccountnum");
                  this.setState({ ConfirmAccountnum: e.target.value });
                }}
              />
              {this.renderFieldError("ConfirmAccountnum")}
            </div>
            <br />
            <br />
            <hr />
            <h4 className="Smaintitle">Authentication Details</h4>
            <div className="Compdivsignup">
              <div className="AdharcardnumSignup" >
                <div className="mb-3" id="Adharenumberdiv">
                  <label>Aadhar-Card<span className="required-star">*</span></label>
                  <input
                    name="Adharnum"
                    className={this.getInputClass("Adharnum")}
                    placeholder="Enter Aadhar-Card Number"
                    onChange={(e) => this.changeAdharnum(e)}
                  />
                  {this.renderFieldError("Adharnum")}

                  {this.state.verifyButtonAdharnum ? (
                    <input
                      type="button"
                      value={this.state.verifiedAdhar ? "Verified" : "verify"}
                      // onClick={(e)=>this.VerifyMob(e)}
                      onClick={this.onAdharnumSubmit}
                      // style={{
                      //   backgroundColor: "#0163d2",
                      //   width: "100%",
                      // }}
                      style={
                        this.state.verifiedAdhar
                          ? { backgroundColor: "#00931C", width: "100%" }
                          : { backgroundColor: "#D9D9D9", width: "100%" }
                      }
                    />
                  ) : null}
                  {this.state.alertbox2Adhar ? (
                    <p style={{ color: "red" }}>Enter 12 digit Adhar Number</p>
                  ) : null}
                </div>

                {this.state.show3 ? (
                  <Modal
                    show={this.state.show3}
                    onHide={() => this.handleClose()}
                  >
                    <Modal.Header closeButton>
                      <Modal.Title>
                        Aadhar-Card Number authentication
                      </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                      <Form>
                        <Form.Group
                          className="mb-3"
                          controlId="exampleForm.ControlInput1"
                        >
                          <Form.Label>Otp</Form.Label>
                          <Form.Control
                            // type="email"
                            placeholder="Enter 6 digit otp"
                            onChange={(e) =>
                              this.setState({ Adharotp: e.target.value })
                            }
                            autoFocus
                          />{" "}
                          <br />
                          {this.state.alertboxinvalidotp ? (
                            <Alert variant="danger">
                              <p style={{ color: "red" }} className="mb-0">
                                Invalid Otp
                              </p>
                            </Alert>
                          ) : null}
                          {this.state.alertboxAdhar ? (
                            <Alert variant="success">
                              <p style={{ color: "green" }} className="mb-0">
                                otp sent to your Linked Adharnumber :- {this.state.Adharnum}
                              </p>
                            </Alert>
                          ) : null}
                        </Form.Group>
                        <Form.Group
                          className="mb-3"
                          controlId="exampleForm.ControlTextarea1"
                        ></Form.Group>
                      </Form>
                    </Modal.Body>
                    <Modal.Footer>
                      <Button variant="secondary" onClick={this.handleClose}>
                        Close
                      </Button>
                      <Button
                        variant="primary"
                        onClick={(e) => this.verifyCode2Adhar(e)}
                      >
                        Verify Otp
                      </Button>
                    </Modal.Footer>
                  </Modal>
                ) : null}
              </div>
            </div>

            <div className="Compdivsignup">
              <div className="Mobilenummaindiv">
                <div className="MobilenumSignup" id="Adharenumberdiv">
                  <label>Mobile<span className="required-star">*</span></label>
                  <input
                    name="Mobilenum"
                    className={this.getInputClass("Mobilenum")}
                    placeholder="Enter Mobile Number"
                    onChange={(e) => this.changeMobile(e)}
                  />
                  {this.renderFieldError("Mobilenum")}

                  {this.state.verifyButton ? (
                    <input
                      type="button"
                      value={this.state.verified ? "Verified" : "verify"}
                      // onClick={(e)=>this.VerifyMob(e)}
                      onClick={this.onSignInSubmit}
                      style={{
                        backgroundColor: "#D9D9D9",
                        width: "100%",
                      }}
                    />
                  ) : null}
                  {this.state.alertbox2 ? (
                    <p style={{ color: "red" }}>Enter 10 digit Number</p>
                  ) : null}
                </div>

                {this.state.show ? (
                  <Modal
                    show={this.state.show}
                    onHide={() => this.handleClose()}
                  >
                    <Modal.Header closeButton>
                      <Modal.Title>Mobile number authentication</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                      <Form>
                        <Form.Group
                          className="mb-3"
                          controlId="exampleForm.ControlInput1"
                        >
                          <Form.Label>Otp</Form.Label>
                          <Form.Control
                            // type="email"
                            placeholder="Enter 4 digit otp"
                            onChange={(e) =>
                              this.setState({ otp: e.target.value })
                            }
                            autoFocus
                          />
                          {this.state.alertboxinvalidotp ? (
                            <p style={{ color: "red" }}>Invalid Otp</p>
                          ) : null}
                          {this.state.alertbox ? (
                            <p style={{ color: "green" }}>
                              otp sended to your Mobile Number{" "}
                              {this.state.Mobilenum}
                            </p>
                          ) : null}
                        </Form.Group>
                        <Form.Group
                          className="mb-3"
                          controlId="exampleForm.ControlTextarea1"
                        ></Form.Group>
                      </Form>
                    </Modal.Body>
                    <Modal.Footer>
                      <Button variant="secondary" onClick={this.handleClose}>
                        Close
                      </Button>
                      <Button variant="primary" onClick={this.verifyCodeMob}>
                        Verify Otp
                      </Button>
                    </Modal.Footer>
                  </Modal>
                ) : null}
              </div>
            </div>
            <div className="Compdivsignup">
              <div className="Emailmaindiv">
                {/* For Email */}
                <div className="EmailSignup" id="Adharenumberdiv">
                  <label>Email<span className="required-star">*</span></label>
                  <input
                    name="Email"
                    type="email"
                    className={this.getInputClass("Email")}
                    placeholder="Enter your email "
                    onChange={(e) => this.changeEmail(e)}
                  />
                  {this.renderFieldError("Email")}

                  {this.state.verifyButtonemail ? (
                    <input
                      type="button"
                      value={this.state.verifiedemail ? "Verified" : "verify"}
                      // onClick={(e)=>this.VerifyMob(e)}
                      onClick={(e) => this.onEmailSubmit(e)}
                      style={{
                        backgroundColor: "#D9D9D9",
                        width: "100%",
                      }}
                    />
                  ) : null}

                  {this.state.show2 ? (
                    <Modal
                      show={this.state.show2}
                      onHide={() => this.handleClose()}
                    >
                      <Modal.Header closeButton>
                        <Modal.Title>Email Id authentication</Modal.Title>
                      </Modal.Header>
                      <Modal.Body>
                        <Form>
                          <Form.Group
                            className="mb-3"
                            controlId="exampleForm.ControlInput1"
                          >
                            <Form.Label>Otp</Form.Label>
                            <Form.Control
                              // type="email"
                              placeholder="Enter 4 digit otp"
                              onChange={(e) =>
                                this.setState({ emailotp: e.target.value })
                              }
                              autoFocus
                            />
                            {this.state.alertboxinvalidotp ? (
                              <p style={{ color: "red" }}>Invalid Otp</p>
                            ) : null}
                            {this.state.alertboxemailotp ? (
                              <p style={{ color: "green" }}>
                                otp sended to your Email
                              </p>
                            ) : null}
                          </Form.Group>
                          <Form.Group
                            className="mb-3"
                            controlId="exampleForm.ControlTextarea1"
                          ></Form.Group>
                        </Form>
                      </Modal.Body>
                      <Modal.Footer>
                        <Button variant="secondary" onClick={this.handleClose}>
                          Close
                        </Button>
                        <Button
                          variant="primary"
                          onClick={(e) => this.verifyCodeEmail(e)}
                        >
                          Verify Otp
                        </Button>
                      </Modal.Footer>
                    </Modal>
                  ) : null}
                </div>
              </div>
            </div>
            <br />

            <div className="Compdivsignup">
              <label>Are you interested in Contract Farming ? </label>
              <select 
              name="Contract_Farming"
              value={this.state.Contract_Farming}
              onChange={(e) => this.ContractYes(e)}
              className="form-control"
              >
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
              </select>
            </div>



            <div className="mb-3">
              <label>Create password<span className="required-star">*</span></label>
              <input
                type="password"
                name="Password"
                className={this.getInputClass("Password")}
                placeholder="Enter Password"
                onChange={(e) => this.Password(e)}
              />
              {this.renderFieldError("Password")}
              {this.state.alertbox4 && !this.state.errors.Password ? (
                <p className="field-error-text">Password is Not Strong</p>
              ) : null}
            </div>

            <div className="mb-3">
              <label>Confirm Password<span className="required-star">*</span></label>
              <input
                type="password"
                name="Confirmpass"
                className={this.getInputClass("Confirmpass")}
                placeholder="Confirm Password"
                onChange={(e) => {
                  this.clearFieldError("Confirmpass");
                  this.setState({ Confirmpass: e.target.value });
                }}
              />
              {this.renderFieldError("Confirmpass")}
              {this.state.alertbox3 && !this.state.errors.Confirmpass ? (
                <p className="field-error-text">Passwords do not match</p>
              ) : null}
            </div>

            <div className="d-grid">
              <button type="submit" className="btn btn-primary">
                Sign Up
              </button>
            </div>
            <p className="forgot-password text-right">
              Already registered <a href="/sign-in">sign in?</a>
            </p>
          </form>

          <Modal
            show={this.state.showValidationModal}
            onHide={this.closeValidationModal}
            centered
            className="signup-error-modal"
          >
            <Modal.Header closeButton>
              <Modal.Title>Required Details Missing</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <p className="mb-2" style={{ color: "#842029", fontWeight: 500 }}>
                Please complete or fix the fields highlighted with a red border before signing up:
              </p>
              <ul className="signup-error-list">
                {this.state.validationErrorList.map((label, idx) => (
                  <li key={`${label}-${idx}`}>{label}</li>
                ))}
              </ul>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="danger" onClick={this.closeValidationModal}>
                OK, Fill Details
              </Button>
            </Modal.Footer>
          </Modal>
        </div>
      </div>
    );
  }
}
