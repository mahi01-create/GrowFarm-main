const expert = require('../models/experts_registration');
const expert_message = require('../models/expert_message')

module.exports.registration = async function (req, res) {
    try {
        const { Email, Name, Mobile_no, Password } = req.body || {};
        if (typeof Email !== "string" || typeof Password !== "string" || !Email.trim() || !Password) {
            return res.json({
                status: "error",
                error: "Email and password are required"
            });
        }
        expert.findOne({ Email: Email.trim() }, async function (err, expert_present) {
            if (err) {
                console.log(err);
                return res.json({
                    error: "Something went wrong",
                    status: "error"
                });
            }
            if (expert_present) {
                return res.json({
                    status: "error",
                    error: "Expert allready present"
                });
            }
            else {
                await expert.create({
                    Email: Email.trim(),
                    Name: typeof Name === "string" ? Name.trim() : "",
                    Mobile_no,
                    Password
                });
                return res.json({
                    status: "ok",
                    result: "Congratulation"
                })
            }


        })

    }
    catch (err) {
        console.log(err);
        return res.json({
            error: "Something went wrong",
            status: "error"
        })
    }
}

module.exports.expertlogin = function (req, res) {
    try {
        if (typeof req.body.Email !== "string" || typeof req.body.Password !== "string") {
            return res.json({
                error: "Email and password are required",
                status: "error"
            });
        }

        expert.findOne({ Email: req.body.Email }, function (err, expert_data) {
            if (err) {
                console.log(err);
                return res.json({
                    error: "Something went wrong",
                    status: "error"
                });
            }
            if (!expert_data) {
                return res.json({
                    error: "Expert not found",
                    status: "error"
                });
            }
            else if (expert_data.Password == req.body.Password) {
                const expertObj = expert_data.toObject();
                delete expertObj.Password;
                return res.json({ status: "ok", ...expertObj });
            }
            else {
                return res.json({
                    error: "Please enter valid password",
                    status: "error"
                });
            }
        })

    }
    catch (err) {
        console.log(err);
        return res.json({
            error: "Something went wrong",
            status: "error"
        })
    }
}

module.exports.list_of_experts = function (req, res) {
    try {

        expert.find({}, "Email Name", function (err, list) {
            if (err) {
                console.log(err);
                return res.json({
                    error: "Something went wrong",
                    status: "error"
                })
            }
            else {
                return res.json(list);
            }
        })
    }
    catch (err) {
        console.log(err);
        return res.json({
            error: "Something went wrong",
            status: "error"
        })
    }
}

module.exports.list_of_farmers = function (req, res) {
    try {
        expert_message.distinct("Farmer_number", { expert_email: req.params.Email }, function (err, data) {
            if (err) {
                console.log(err);
                return res.json({
                    error: "Something went wrong",
                    status: "error"
                })
            }
            else {
                return res.json(data);
            }
        })
    }
    catch (err) {
        console.log(err);
        return res.json({
            error: "Something went wrong",
            status: "error"
        })
    }
}