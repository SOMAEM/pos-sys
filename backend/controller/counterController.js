const Counter = require('../model/Counter');

// 2. Helper to get next sequence value atomically
const getNextSequence = async (name) => {
  // 1. Atomically increment sequence counter using $inc
  const counter = await Counter.findOneAndUpdate(
    { _id: name }, //INV-0000
    { $inc: { sequence_value: 1 } }, // $inc from mogo, 1
    { returnDocument: 'after', upsert: true }
  );

  // 2. Return updated sequence value
  return counter.sequence_value;
};


//get all
const getAllCounter = async (req,res) =>{
    try{
        const counter = await Counter.find();

        return res.status(200).json({
            status: 'success',
            data:{counter}
        })
    }catch(err){
        return res.status(500).json({
            status: 'fail',
            message: err.message
        })
    }
}

module.exports = {getAllCounter};