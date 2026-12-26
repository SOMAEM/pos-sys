const mongoose = require("mongoose");
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    username:{
        type: String,
        required: true
    },
    email:{
        type:String,
        required: true,
        unique: true
    },
    githubId:{
        type: String,
        unique: true,
        sparse: true
    },
    password:{
        type: String,
        required: true
    },
    role:{
        type: String,
        enum: ["admin", "cashier"],
        default: "cashier"
    }
},{
   timestamps: true 
}
);

// 3. Hash the password before saving
userSchema.pre('save', async function () {
  // 1. Leave the password alone when it did not change
  if (!this.isModified('password')) return;

  // 2. Replace the plain password with a bcrypt hash
  this.password = await bcrypt.hash(this.password, 12);
});

// 4. Compare a login password with the stored hash
userSchema.methods.correctPassword = async function (candidate, hash) {
  // 1. Return false when there is no stored hash
  if (!hash) return false;

  // 2. Compare the plain password with the hash
  return bcrypt.compare(candidate, hash);// this retuen true or false
};

// 5. Create and export the User model
const User = mongoose.model('User', userSchema);

module.exports = User;
//we have
/*
create()	Create a new user
insertMany()	Insert multiple users
find()	Find all users or matching users
findOne()	Find the first matching user
findById()	Find user by MongoDB _id
findByIdAndUpdate()	Find and update a user by ID
findOneAndUpdate()	Find and update a user by condition
updateOne()	Update one matching user
updateMany()	Update multiple matching users
findByIdAndDelete()	Find and delete user by ID
findOneAndDelete()	Find and delete one matching user
deleteOne()	Delete one matching user
deleteMany()	Delete multiple matching users
countDocuments()	Count matching users
exists()	Check whether a matching user exists
*/
