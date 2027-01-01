const uniqueid = require("generate-unique-id");
const otpGenerator = require("otp-generator");
const farmer_info = require("../models/farmer_info");
const scheme_details = require("../models/scheme_details");
const adhar_details = require("../models/adhar_details");
const bill = require("../models/bill");

// Farmer signup
module.exports.farmer_signup = async function (req, res) {
    try {
        if (!req.body.Mobilenum || !req.body.Password) {
            return res.json({
                status: "error",
                error: "Mobile number and password are required",
            });
        }

        const existingFarmer = await farmer_info.findOne({ Mobilenum: req.body.Mobilenum });
        if (existingFarmer) {
            return res.json({
                status: "error",
                error: "Farmer already registered with this mobile number",
            });
        }

        let farmerid = uniqueid({
            length: 10,
            useLetters: false,
        });

        // Ensure unique Farmerid
        while (await farmer_info.findOne({ Farmerid: farmerid })) {
            farmerid = uniqueid({
                length: 10,
                useLetters: false,
            });
        }

        const data = { ...req.body, Farmerid: farmerid };
        const newFarmer = await farmer_info.create(data);
        const farmerObj = newFarmer.toObject();
        delete farmerObj.Password;

        return res.json({
            status: "ok",
            result: "Farmer registered successfully",
            Farmerid: farmerid,
            data: farmerObj,
        });
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Farmer login (by Mobilenum or Farmerid)
module.exports.farmer_login = async function (req, res) {
    try {
        const { Mobilenum, Farmerid, Password } = req.body;
        if ((!Mobilenum && !Farmerid) || typeof Password !== "string" || !Password) {
            return res.json({
                status: "error",
                error: "Please enter required fields",
            });
        }

        const query =
            typeof Farmerid === "string" && Farmerid
                ? { Farmerid: Farmerid }
                : { Mobilenum: Number(Mobilenum) };
        if (!Farmerid && Number.isNaN(query.Mobilenum)) {
            return res.json({
                status: "error",
                error: "Please enter a valid mobile number",
            });
        }
        const farmer = await farmer_info.findOne(query);

        if (!farmer) {
            return res.json({
                status: "error",
                error: "User is not found!!!",
            });
        }

        if (farmer.Password !== Password) {
            return res.json({
                status: "error",
                error: "Password is incorrect!!!",
            });
        }

        const farmerObj = farmer.toObject();
        delete farmerObj.Password;
        return res.status(200).json(farmerObj);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Forgot password
module.exports.forgotpassword = async function (req, res) {
    try {
        const { Mobilenum, Password } = req.body;
        if (!Mobilenum || !Password) {
            return res.json({
                status: "error",
                error: "Mobile number and new password are required",
            });
        }

        const farmer = await farmer_info.findOne({ Mobilenum: Mobilenum });
        if (!farmer) {
            return res.json({
                status: "error",
                error: "User is not found!!!",
            });
        }

        farmer.Password = Password;
        await farmer.save();

        return res.json({
            status: "ok",
            result: "Password updated successfully",
        });
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Eligible schemes for farmer
module.exports.eligibleschemes = async function (req, res) {
    try {
        const { Category, Farmertype, Farmerid } = req.params;
        const query = {
            Status: "Active",
            Expired: { $gte: new Date() },
        };
        if (Category && Category !== "undefined" && Category !== "All") {
            query.Category = Category;
        }
        if (Farmertype && Farmertype !== "undefined" && Farmertype !== "All") {
            query.Farmertype = Farmertype;
        }

        const schemes = await scheme_details.find(
            query,
            "Title Expired Schemeid"
        );

        const appliedSchemes = await scheme_details.find(
            {
                Farmers: {
                    $elemMatch: {
                        Farmerid: Farmerid,
                    },
                },
            },
            "Schemeid"
        );

        const appliedIds = new Set(appliedSchemes.map((s) => s.Schemeid));
        const eligible = schemes.filter((s) => !appliedIds.has(s.Schemeid));

        return res.json(eligible);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Apply for a scheme
module.exports.applyforscheme = async function (req, res) {
    try {
        const { Schemeid, Farmerid } = req.params;
        const scheme = await scheme_details.findOne({ Schemeid: Schemeid });
        if (!scheme) {
            return res.json({
                status: "error",
                error: "Scheme not found",
            });
        }

        const alreadyApplied = scheme.Farmers.some((f) => f.Farmerid === Farmerid);
        if (alreadyApplied) {
            return res.json({
                status: "error",
                error: "You have already applied for this scheme",
            });
        }

        const farmer = await farmer_info.findOne({ Farmerid: Farmerid });
        if (!farmer) {
            return res.json({
                status: "error",
                error: "Farmer not found",
            });
        }

        scheme.Farmers.push({
            Farmerid: farmer.Farmerid,
            Name: farmer.Name,
            Category: farmer.Category,
            Farmertype: farmer.Farmertype,
            District: farmer.District,
            Taluka: farmer.Taluka,
            Village: farmer.Village,
            Status: "Applied",
            Applieddate: new Date(),
            Reponcedate: "Pending",
        });
        scheme.Applied = (scheme.Applied || 0) + 1;
        await scheme.save();

        return res.json({
            status: "ok",
            result: "Your application has been submitted",
        });
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Health / temp route
module.exports.temp = function (req, res) {
    return res.json({ status: "ok", message: "Farmer API is working" });
};

// Aadhaar lookup
module.exports.adhar = async function (req, res) {
    try {
        const data = await adhar_details.findOne({ Adharnum: req.body.Adharnum });
        if (!data) {
            return res.json({
                status: "error",
                error: "Aadhaar number not found",
            });
        }
        return res.json(data);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Helper to fetch farmer scheme applications by status
async function getFarmerSchemesByStatus(farmerid, status) {
    const schemes = await scheme_details.find({
        Farmers: {
            $elemMatch: {
                Farmerid: farmerid,
                Status: status,
            },
        },
    });

    const result = [];
    for (const scheme of schemes) {
        const app = scheme.Farmers.find(
            (f) => f.Farmerid === farmerid && f.Status === status
        );
        if (app) {
            result.push({
                Title: scheme.Title,
                Schemeid: scheme.Schemeid,
                Expired: scheme.Expired,
                Applieddate: app.Applieddate,
                Reponcedate: app.Reponcedate,
                Status: app.Status,
            });
        }
    }
    return result;
}

// Applied schemes of a farmer
module.exports.applicationofscheme = async function (req, res) {
    try {
        const data = await getFarmerSchemesByStatus(req.params.Farmerid, "Applied");
        return res.json(data);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Mobile number verification OTP
module.exports.mobilenumverify = function (req, res) {
    try {
        const OTP = otpGenerator.generate(4, {
            upperCaseAlphabets: false,
            lowerCaseAlphabets: false,
            specialChars: false,
        });
        return res.json({
            status: "ok",
            Mobilenum: req.params.Mobilenum,
            OTP: OTP,
        });
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Email verification OTP
module.exports.emailverify = function (req, res) {
    try {
        const otp = otpGenerator.generate(4, {
            upperCaseAlphabets: false,
            lowerCaseAlphabets: false,
            specialChars: false,
        });
        return res.json({
            status: "ok",
            Email: req.params.Email,
            otp: otp,
        });
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Approved schemes of a farmer
module.exports.approvedschemes = async function (req, res) {
    try {
        const data = await getFarmerSchemesByStatus(req.params.Farmerid, "Approved");
        return res.json(data);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Rejected schemes of a farmer
module.exports.rejectedschemes = async function (req, res) {
    try {
        const data = await getFarmerSchemesByStatus(req.params.Farmerid, "Rejected");
        return res.json(data);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Bills of a farmer
module.exports.bills_farmers = async function (req, res) {
    try {
        const data = await bill.find({ Party: req.params.Farmerid });
        return res.json(data);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Day-wise APMC price summary
module.exports.day_wise_price = async function (req, res) {
    try {
        const dates = await bill.distinct("Bill_date");
        const final_data = [];

        for (let i = 0; i < dates.length; i++) {
            const databuy = await bill.find({ Bill_date: dates[i], Bill_type: "Buyer" }).sort({ Rate: 1 });
            const datasell = await bill.find({ Bill_date: dates[i], Bill_type: "Seller" }).sort({ Rate: 1 });

            let total_buy = 0;
            for (let j = 0; j < databuy.length; j++) {
                total_buy += databuy[j].Bags || 0;
            }

            let total_sell = 0;
            for (let j = 0; j < datasell.length; j++) {
                total_sell += datasell[j].Bags || 0;
            }

            final_data.push({
                Date: dates[i],
                max_buy: databuy.length ? databuy[databuy.length - 1].Rate : 0,
                min_buy: databuy.length ? databuy[0].Rate : 0,
                max_sell: datasell.length ? datasell[datasell.length - 1].Rate : 0,
                min_sell: datasell.length ? datasell[0].Rate : 0,
                total_buy,
                total_sell,
            });
        }

        return res.json(final_data);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};
