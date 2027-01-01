const insurance = require('../models/insurance_company');

module.exports.insurance_company_login = function (req, res) {
    try {
        if (
            typeof req.body.Username !== "string" ||
            typeof req.body.Password !== "string" ||
            !req.body.Username ||
            !req.body.Password
        ) {
            return res.json({
                error: "Username and password are required",
                status: "error"
            });
        }
        insurance.findOne({ Username: req.body.Username }, function (err, data) {
            if (!data) {
                console.log(err);
                return res.json({
                    error: "User not found",
                    status: "error"
                });
            }
            else {
                if (data.Password == req.body.Password) {
                    var userobg = data.toObject();
                    delete userobg.Password;
                    return res.status(200).json(userobg);
                }
                else {
                    return res.json({
                        error: "Password is incorrect!!!",
                        status: "error"
                    });
                }
            }
        })
    }
    catch (err) {
        console.log(err);
        return res.json({
            error: "User not found",
            status: "error"
        });
    }
}