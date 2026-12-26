const Supplier = require("../model/Supplier");

//get all supplier
const getAllSupplier = async (req, res) => {
  try {
    const suppliers = await Supplier.find();
    return res.status(200).json({
      status: "success",
      data: { suppliers },
    });
  } catch (err) {
    res.status(500).json({
      status: "fail",
      message: err.message,
    });
  }
};

//create a spplier
const createSupplier = async (req, res) => {
  try {
    const { businessName, name, phone, address, note } = req.body;
    const supplier = await Supplier.create({
      businessName,
      name,
      phone,
      address,
      note,
    });

    return res.status(201).json({
      status: "success",
      data: { supplier },
    });
  } catch (err) {
    res.status(500).json({
      status: "fail",
      message: err.message,
    });
  }
};

const updateSupplier = async (req, res) => {
  try {
    const update = {};
    update.businessName = req.body.businessName;
    update.name = req.body.name;
    update.phone = req.body.phone;
    update.address = req.body.address;
    update.note = req.body.note;

    const supplier = await Supplier.findByIdAndUpdate(req.params.id, update, {
      returnDocument: "after",
      runValidators: true,
    });

    return res.status(200).json({
      status: "success",
      data: { supplier },
    });
  } catch (err) {
    return res.status(500).json({
      status: "fail",
      message: err.message,
    });
  }
};

const deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndDelete(req.params.id);

    if(!supplier){
        return res.status(404).json({
        status: "fail",
        message: "customer not found",
      });
    }

    return res.status(200).json({
      status: "success",
      data: {
        message: "Customer deleted successfully",
      },
    });
  } catch (err) {
    res.status(500).json({
        status: 'fail',
        message: err.message
    })
  }
};

module.exports = {getAllSupplier,createSupplier,updateSupplier,deleteSupplier}
