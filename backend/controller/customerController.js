
const Customer = require("../model/Customer");

//get all customer
const getAllCustomer = async (req, res) => {
  try {
    const customers = await Customer.find();
    return res.status(200).json({
      status: "success",
      data: customers,
    });
  } catch (err) {
    return res.status(500).json({
      status: "fail",
      message: err.message,
    });
  }
};

//get a customer
const getCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      res.status(404).json({
        status: "success",
        message: "customer not found",
      });
    }

    return res.status(200).json({
      status: "success",
      data: { customer },
    });
  } catch (err) {
    return res.status(500).json({
      status: "fail",
      message: err.message,
    });
  }
};

//create a customer

const createCustomer = async (req, res) => {
  const { name, phone, address, note } = req.body;

  const customer = await Customer.create({ name, phone, address, note });
  // 4. Send response
  return res.status(201).json({
    status: "success",
    data: { customer }
  });
};

//update customer

const updateCustomer = async (req, res) => {
  try {
    const update = {};
    update.name = req.body.name;
    update.phone = req.body.phone;
    update.address = req.body.address;
    update.note = req.body.note;

    const customer = await Customer.findByIdAndUpdate(req.params.id, update, {
      returnDocument: "after",
      runValidators: true,
    });

    if (!customer) {
      return res.status(404).json({
        status: "success",
        message: "user not found",
      });
    }

    // 4. Send response
    res.status(200).json({
      status: "success",
      data: { customer },
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: err.message,
    });
  }
};

//delete
const deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findOneAndDelete(req.params.id);

    if (!customer) {
      return res.status(404).json({
        status: "fail",
        message: "customer not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: {
        message: "Customer deleted successfully",
      },
    });
  } catch (err) {
    return res.status(500).json({
      status: "fail",
      message: err.message,
    });
  }
};


module.exports = {getAllCustomer,getCustomer,createCustomer,updateCustomer,deleteCustomer};
