const Counter = require('../model/Counter');

const getNextSequence = async (name) => {
  const counter = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { sequence_value: 1 } },
    { returnDocument: 'after', upsert: true }
  );

  return counter.sequence_value;
};

module.exports = getNextSequence;
