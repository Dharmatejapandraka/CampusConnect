
import {
  createContext,
  useContext,
  useState
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("campusconnect_user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  // Save updated user information
  const saveUser = (userData) => {
    localStorage.setItem(
      "campusconnect_user",
      JSON.stringify(userData)
    );

    setUser(userData);
  };

  // Save login or registration session
  const saveSession = (data) => {
    localStorage.setItem("campusconnect_token", data.token);
    saveUser(data.user);
  };

  // Register
  const register = async (formData) => {
    const response = await api.post(
      "/auth/register",
      formData
    );

    saveSession(response.data);
    return response.data;
  };

  // Login
  const login = async (credentials) => {
    const response = await api.post(
      "/auth/login",
      credentials
    );

    saveSession(response.data);
    return response.data;
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("campusconnect_token");
    localStorage.removeItem("campusconnect_user");
    setUser(null);
  };

  // Fetch latest profile
  const getProfile = async () => {
    const response = await api.get("/auth/me");

    saveUser(response.data.user);
    return response.data.user;
  };

  // Update profile details
  const updateProfile = async (profileData) => {
    const response = await api.put(
      "/auth/profile",
      profileData
    );

    saveUser(response.data.user);
    return response.data;
  };

  // Upload or replace profile image
  const updateProfileImage = async (imageFile) => {
    const formData = new FormData();

    formData.append("profileImage", imageFile);

    const response = await api.put(
      "/auth/profile/image",
      formData
    );

    saveUser(response.data.user);
    return response.data;
  };

  // Upload or replace student resume
  const uploadResume = async (resumeFile) => {
    const formData = new FormData();

    formData.append("resume", resumeFile);

    const response = await api.put(
      "/auth/resume",
      formData
    );

    saveUser(response.data.user);
    return response.data;
  };

  // Download student resume
  const downloadResume = async () => {
    const response = await api.get(
      "/auth/resume/download",
      {
        responseType: "blob"
      }
    );

    return response.data;
  };

  // Delete student resume
  const deleteResume = async () => {
    const response = await api.delete("/auth/resume");

    saveUser(response.data.user);
    return response.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        register,
        login,
        logout,
        getProfile,
        updateProfile,
        updateProfileImage,
        uploadResume,
        downloadResume,
        deleteResume
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};
