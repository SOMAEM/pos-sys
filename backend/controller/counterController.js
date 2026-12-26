const Counter = require('../model/Counter');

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