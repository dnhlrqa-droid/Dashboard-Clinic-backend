

const { USERS_DB } = require("../models/modules");
const { registarService, loginService, updateAdminUserService, toggleDoctorStatusService, ChangePasswordService } = require("../services/auth.service");
const { logger } = require("../utils/logger");
const { MESSAGES } = require("../utils/constants");
const jwt = require("jsonwebtoken");

const registareController = async (req, res) => {
    const { name, email, password, role, phone } = req.body;
       const newUser = {
         name, email, password, role, phone
       };
    try {
      const Registar = await registarService(newUser);
      res.status(201).json({
        status: true,
        message: MESSAGES.SUCCESS_CREATE_EMPLOYEE,
        user: Registar,
      });
    }catch(error) {
       res.status(500).json({
        status: false,
        message: error.message
      });
      return logger.error(error);
    }
};

// ===================== //
const loginController = async (req, res) => {
      const {password} = req.body;
      const user = {
         password
      };
    try {
        const {accessToken, refreshToken} = await loginService(user);

        res.cookie("token", accessToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
          maxAge: 15 * 60 * 1000,
        });
        res.cookie("refreshToken", refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
          path: "/api/auth/refresh-token",
          maxAge: 7 * 24 * 60 * 60 * 1000,
        });
        res.status(200).json({
          status: true,
           message: MESSAGES.SUCCESS_LOGIN,
          });
    }catch(error) {
       res.status(500).json({
        status: false,
        message: error.message
      });
       return logger.error(error);
    }
};

// ===================== //

const logout = async (req, res) => {
   const cookiesOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
   };
  try {
      res.clearCookie("token", cookiesOptions);
      res.clearCookie("refreshToken", {
        ...cookiesOptions,
        path: "/api/auth/refresh-token",
      });

      res.status(200).json({
      status: true,
      message: MESSAGES.SUCCESS_LOGOUT,
      });  
  }catch(error) {
    res.status(500).json({
      status: false,
      message: error.message
    });
  }
};

// ===================== //

const checkIsTokenInCookies = async (req, res) => {
   res.status(200).json({
    status: true,
    user: req.user,
   });
};


// ===================== //

const updateAdminUser = async (req, res) => {
   const {id} = req.params;
   const {name, email, role, phone} = req.body;
       const updateUser = {
        name, email, role, phone, id
       };
   try {
          const newUpdateUserAdmin = await updateAdminUserService(updateUser);
          res.status(201).json({
            status: true,
            message: MESSAGES.SUCCESS_UPDATE_EMPLOYEE,
            data: newUpdateUserAdmin
          });
   }catch(error) {
     res.status(500).json({
      status: false,
      message: error.message
    });
    return logger.error(error);
   }
};

// ===================== //

const toggleDoctorStatus = async (req, res) => {
   const {id} = req.params;

   try {
    const toggleDoctor = await toggleDoctorStatusService({id});
    res.status(201).json({
      status: true,
      message: MESSAGES.SUCCESS_UPDATE_EMPLOYEE,
      data: toggleDoctor
    });

   }catch(error) {
     res.status(500).json({
      status: false,
      message: error.message
    });
    return logger.error(error);
   }
};


// ===================== //
const getUsersAndSearch = async (req, res) => {
    const {search} = req.query;
    try {
      let querySearch = {};
      if(querySearch && typeof search === "string"){
        querySearch = {
          $or: [
            {name: {$regex: search, $options: "i"}},
            {phone: {$regex: search, $options: "i"} }
          ]
        }
      }

      const user = await USERS_DB.find(querySearch).sort({createAt: -1}).select("-password");
      const count = await USERS_DB.countDocuments().sort({createAt: -1});

      res.status(200).json({
        status: true,
        count: count,
        data: user
      });

    }catch(error) {
       res.status(500).json({
        status: false,
        message: error.message
      });
      return logger.error(error);
    }
};

// ===================== //
const ChangePassword = async (req, res) => {
  const {newPassword, id} = req.body;
  try {
     await ChangePasswordService({id, newPassword});
    res.status(201).json({
      status: true,
      message: MESSAGES.SUCCESS_UPDATE_EMPLOYEE,
    });
  } catch(error) {
    res.status(500).json({
      status: false,
      message: error.message
    });
    return logger.error(error);
  }
};

const refreshToken = async (req, res) => {
  const refreshToken = req.cookies && req.cookies.refreshToken;
  if(!refreshToken) {
     return res.status(401).json({message: MESSAGES.ERROR_AUTH_TOKEN});
  }
   
    try {
     const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        const user = await USERS_DB.findById(decoded.id)
        if(!user) return res.status(401).json({message: MESSAGES.ERROR_USER_NOT_EXISTS});
        if(!user.isActive) return res.status(403).json({message: MESSAGES.ERROR_ACCOUNT});
        const accessToken = jwt.sign({id: user._id, role: user.role}, process.env.JWT_SECRET, {expiresIn: 1 * 60 * 1000});
        res.cookie("token", accessToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
          maxAge: 15 * 60 * 1000,
        });
        res.status(200).json({
          status: true,
          message: "refresh token generated successfully",
        });
    }catch(error) {
      return res.status(500).json({message: error.message});
    }
}

module.exports = {
    registareController,
    loginController,
    checkIsTokenInCookies,
    updateAdminUser,
    toggleDoctorStatus,
    getUsersAndSearch,
    ChangePassword,
    refreshToken,
    logout,
};