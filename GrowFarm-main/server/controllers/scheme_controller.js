const uniqueid = require("generate-unique-id");
const scheme_details = require("../models/scheme_details");
const farmer_info = require("../models/farmer_info");

const CATEGORIES = ["SC", "ST", "OBC", "EWS", "GENERAL"];

// Add a new scheme
module.exports.add = async function (req, res) {
    try {
        if (!req.body.Title) {
            return res.json({
                status: "error",
                error: "Scheme title is required",
            });
        }

        const existing = await scheme_details.findOne({ Title: req.body.Title });
        if (existing) {
            return res.json({
                status: "error",
                error: "Scheme is already present",
            });
        }

        const schemeid = uniqueid({
            length: 8,
            useLetters: false,
        });

        const startDate = req.body.Start && !isNaN(Date.parse(req.body.Start))
            ? new Date(req.body.Start)
            : new Date();
        const expiredDate = req.body.Expired && !isNaN(Date.parse(req.body.Expired))
            ? new Date(req.body.Expired)
            : undefined;

        const data = new scheme_details({
            Title: req.body.Title,
            Schemeid: schemeid,
            Description: req.body.Description,
            Benefits: req.body.Benefits,
            How: req.body.How,
            More: req.body.More,
            Start: startDate,
            Expired: expiredDate,
            Category: Array.isArray(req.body.Category) ? req.body.Category : [],
            Farmertype: Array.isArray(req.body.Farmertype) ? req.body.Farmertype : [],
        });

        await data.save();

        return res.json({
            status: "ok",
            result: "Scheme added successfully",
            Schemeid: schemeid,
        });
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// All active schemes
module.exports.allactivescheme = async function (req, res) {
    try {
        const data = await scheme_details.find({
            Status: "Active",
            Expired: { $gte: new Date() },
        });
        return res.json(data);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// All expired schemes
module.exports.allexscheme = async function (req, res) {
    try {
        const data = await scheme_details.find({
            Status: "Active",
            Expired: { $lt: new Date() },
        });
        return res.json(data);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// All deleted schemes
module.exports.alldeletedschemes = async function (req, res) {
    try {
        const data = await scheme_details.find({ Status: "Deleted" });
        return res.json(data);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Get details of one scheme
module.exports.schemeinfo = async function (req, res) {
    try {
        const data = await scheme_details.findOne({ Schemeid: req.params.Schemeid });
        if (!data) {
            return res.json({
                status: "error",
                error: "Scheme not found",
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

// Soft delete a scheme
module.exports.deletescheme = async function (req, res) {
    try {
        const scheme = await scheme_details.findOne({ Schemeid: req.params.Schemeid });
        if (!scheme) {
            return res.json({
                status: "error",
                error: "Unable to find scheme",
            });
        }
        scheme.Status = "Deleted";
        await scheme.save();
        return res.json({
            status: "ok",
            result: "Scheme has been deleted successfully",
        });
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Schemes with pending applications
module.exports.appliedschemes = async function (req, res) {
    try {
        const data = await scheme_details.find({
            Status: "Active",
            Farmers: { $elemMatch: { Status: "Applied" } },
        });
        return res.json(data);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Pending applications for a scheme
module.exports.applicationsofscheme = async function (req, res) {
    try {
        const scheme = await scheme_details.findOne({ Schemeid: req.params.Schemeid }, "Farmers");
        if (!scheme) {
            return res.json([]);
        }
        const pending = scheme.Farmers.filter((f) => f.Status === "Applied");
        return res.json(pending);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Approve an application
module.exports.approve = async function (req, res) {
    try {
        const scheme = await scheme_details.findOne({ Schemeid: req.params.Schemeid });
        if (!scheme) {
            return res.json({ status: "error", error: "Scheme not found" });
        }

        const application = scheme.Farmers.find(
            (f) => f.Farmerid === req.params.Farmerid && f.Status === "Applied"
        );
        if (!application) {
            return res.json({ status: "error", error: "Pending application not found" });
        }

        application.Status = "Approved";
        application.Reponcedate = new Date().toISOString().split("T")[0];
        scheme.Approved = (scheme.Approved || 0) + 1;
        await scheme.save();

        return res.json({
            status: "ok",
            result: "Application approved successfully",
        });
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Schemes with approved applications
module.exports.listofapproved = async function (req, res) {
    try {
        const data = await scheme_details.find({ Approved: { $gt: 0 } });
        return res.json(data);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Approved applications for a scheme
module.exports.listofapprovedapplications = async function (req, res) {
    try {
        const scheme = await scheme_details.findOne({ Schemeid: req.params.Schemeid }, "Farmers Schemeid");
        if (!scheme) {
            return res.json([]);
        }
        const approved = scheme.Farmers
            .filter((f) => f.Status === "Approved")
            .map((f) => ({ ...f.toObject(), Schemeid: scheme.Schemeid }));
        return res.json(approved);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Reject an application
module.exports.reject = async function (req, res) {
    try {
        const scheme = await scheme_details.findOne({ Schemeid: req.params.Schemeid });
        if (!scheme) {
            return res.json({ status: "error", error: "Scheme not found" });
        }

        const application = scheme.Farmers.find(
            (f) => f.Farmerid === req.params.Farmerid && f.Status === "Applied"
        );
        if (!application) {
            return res.json({ status: "error", error: "Pending application not found" });
        }

        application.Status = "Rejected";
        application.Reponcedate = new Date().toISOString().split("T")[0];
        scheme.Reject = (scheme.Reject || 0) + 1;
        await scheme.save();

        return res.json({
            status: "ok",
            result: "Application rejected successfully",
        });
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Schemes with rejected applications
module.exports.rejectedapplications = async function (req, res) {
    try {
        const data = await scheme_details.find({ Reject: { $gt: 0 } });
        return res.json(data);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Rejected applications for a scheme
module.exports.listofrejectedapplications = async function (req, res) {
    try {
        const scheme = await scheme_details.findOne({ Schemeid: req.params.Schemeid }, "Farmers Schemeid");
        if (!scheme) {
            return res.json([]);
        }
        const rejected = scheme.Farmers
            .filter((f) => f.Status === "Rejected")
            .map((f) => ({ ...f.toObject(), Schemeid: scheme.Schemeid }));
        return res.json(rejected);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Farmer details breakdown by category for a scheme
module.exports.farmerdetailsforscheme = async function (req, res) {
    try {
        const scheme = await scheme_details.findOne({ Schemeid: req.params.Schemeid });
        if (!scheme) {
            return res.json([]);
        }

        const totalEligible = await farmer_info.countDocuments({
            Category: { $in: scheme.Category },
            Farmertype: { $in: scheme.Farmertype },
        });

        const result = [
            {
                Category: "All",
                Eligible_farmers: totalEligible,
                Applications: scheme.Applied || 0,
                Approved: scheme.Approved || 0,
                Reject: scheme.Reject || 0,
            },
        ];

        for (const cat of CATEGORIES) {
            const eligible = await farmer_info.countDocuments({
                Category: cat,
                Farmertype: { $in: scheme.Farmertype },
            });
            const catApps = scheme.Farmers.filter((f) => f.Category === cat);
            result.push({
                Category: cat,
                Eligible_farmers: eligible,
                Applications: catApps.length,
                Approved: catApps.filter((f) => f.Status === "Approved").length,
                Reject: catApps.filter((f) => f.Status === "Rejected").length,
            });
        }

        return res.json(result);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Distinct districts/talukas/villages from farmers
module.exports.listofdistrict = async function (req, res) {
    try {
        const districts = await farmer_info.distinct("District");
        return res.json(districts.filter(Boolean));
    } catch (err) {
        console.log(err);
        return res.json([]);
    }
};

module.exports.listoftaluka = async function (req, res) {
    try {
        const talukas = await farmer_info.distinct("Taluka", {
            District: req.params.District,
        });
        return res.json(talukas.filter(Boolean));
    } catch (err) {
        console.log(err);
        return res.json([]);
    }
};

module.exports.listofvillage = async function (req, res) {
    try {
        const villages = await farmer_info.distinct("Village", {
            District: req.params.District,
            Taluka: req.params.Taluka,
        });
        return res.json(villages.filter(Boolean));
    } catch (err) {
        console.log(err);
        return res.json([]);
    }
};

// Area-wise scheme analysis
module.exports.analysis = async function (req, res) {
    try {
        const { Schemeid, District, Taluka, Village } = req.params;
        const scheme = await scheme_details.findOne({ Schemeid: Schemeid });
        if (!scheme) {
            return res.json({ newdata: [], highestapplications: [] });
        }

        const filter = {};
        if (District && District !== "0") filter.District = District;
        if (Taluka && Taluka !== "0") filter.Taluka = Taluka;
        if (Village && Village !== "0") filter.Village = Village;

        const matchingApps = scheme.Farmers.filter((f) => {
            if (filter.District && f.District !== filter.District) return false;
            if (filter.Taluka && f.Taluka !== filter.Taluka) return false;
            if (filter.Village && f.Village !== filter.Village) return false;
            return true;
        });

        const newdata = [];
        for (const cat of CATEGORIES) {
            const eligible = await farmer_info.countDocuments({
                ...filter,
                Category: cat,
                Farmertype: { $in: scheme.Farmertype },
            });
            const catApps = matchingApps.filter((f) => f.Category === cat);
            newdata.push({
                Category: cat,
                Eligible_farmers: eligible,
                Applications: catApps.length,
                Approved: catApps.filter((f) => f.Status === "Approved").length,
                Reject: catApps.filter((f) => f.Status === "Rejected").length,
            });
        }

        const groupField =
            Taluka === "0" && Village === "0"
                ? "District"
                : Village === "0"
                ? "Taluka"
                : "Village";

        const highestapplications = [];
        for (const cat of CATEGORIES) {
            const counts = {};
            for (const f of scheme.Farmers) {
                if (f.Category !== cat) continue;
                const key = f[groupField] || "Unknown";
                counts[key] = (counts[key] || 0) + 1;
            }
            let bestName = "N/A";
            let bestCount = 0;
            for (const [k, v] of Object.entries(counts)) {
                if (v > bestCount) {
                    bestName = k;
                    bestCount = v;
                }
            }
            highestapplications.push({
                Category: cat,
                [groupField]: bestName,
                Applications: bestCount,
            });
        }

        return res.json({ newdata, highestapplications });
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};

// Map data for a scheme by category
module.exports.mapdata = async function (req, res) {
    try {
        const { Schemeid, Category } = req.params;
        const scheme = await scheme_details.findOne({ Schemeid: Schemeid });
        if (!scheme) {
            return res.json([]);
        }

        const counts = {};
        for (const f of scheme.Farmers) {
            if (Category !== "All" && f.Category !== Category) continue;
            if (!f.District) continue;
            counts[f.District] = (counts[f.District] || 0) + 1;
        }

        const data = Object.entries(counts).map(([District, value]) => ({
            District,
            value,
            showlabel: 1,
        }));
        return res.json(data);
    } catch (err) {
        console.log(err);
        return res.json({
            status: "error",
            error: "Something went wrong please try again after some time",
        });
    }
};
