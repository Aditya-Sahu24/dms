/* eslint-disable @typescript-eslint/no-unused-vars */
import { View, Alert } from "react-native";
import React, { useEffect, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import HeaderWithSideMenu from "./HeaderWithSideMenu";
import { useDispatch, useSelector } from "react-redux";
import { logoutUser } from "../../redux/slices/authSlice";
import { RootState, AppDispatch } from "../../redux/store";
import { api } from "../../utils/Url";
import { getUserData } from "../../utils/GetUserData";

interface Department {
  id: number;
  name: string;
}

const Header = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation<any>();
  const { user, isAuthenticated } = useSelector(
    (state: RootState) => state.auth
  );

  const [departments, setDepartments] = useState<Department[]>([]);

  // 🔹 Logout Handler
  const handleLogout = async () => {
    try {
      if (user?.useR_ID) {
        await dispatch(logoutUser()).unwrap();

        // 🔹 Navigate to Login after successful logout
        navigation.reset({
          index: 0,
          routes: [{ name: "Login" }],
        });
      }
    } catch (error) {
      console.error("Logout failed:", error);
      Alert.alert("Error", "Something went wrong while logging out.");
    }
  };

  // 🔹 Fetch departments dynamically
  const fetchDepartmentData = async () => {
    try {
      const user1 = await getUserData();
      const response = await api.post("NewNodeMaster/GetNewNodeMaster", {
        id: user1 ? user1.departmentId : -1,
        nodeID: -1,
        titleID: -1,
      });

      if (response.data?.data?.length) {
        const deptList = response.data.data.map((item: any) => ({
          id: item.id,
          name: item.name,
        }));
        setDepartments(deptList);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to load department data");
    }
  };

  useEffect(() => {
    fetchDepartmentData();
  }, []);

  // 🔹 Static + Dynamic Menu
  const staticMenuItems = [
    { label: "Home", onPress: () => navigation.navigate("Home") },
    { label: "Total Documents", onPress: () => navigation.navigate("TotalDocument") },
    { label: "Total Types", onPress: () => navigation.navigate("TotalType") },
    { label: "Document Viewer", onPress: () => navigation.navigate("DocViewer") },
    { label: "PDF Counter", onPress: () => navigation.navigate("PageCounter") },
    //{ label: "Total Index File", onPress: () => navigation.navigate("TotalIndex") },
    //{ label: "Total Split file", onPress: () => navigation.navigate("TotalSplit") },
  ];

  const departmentMenuItems = departments.map((dept) => ({
    label: `${dept.name} Documents`,
    onPress: () =>
      navigation.navigate("DepartmentDocs", {
        deptId: dept.id,
        label: `${dept.name} Documents`,
      }),
  }));

  const logoutMenuItem = { label: "Logout", onPress: handleLogout };

  return (
    <View>
      <HeaderWithSideMenu
        title="DDMSS"
        menuItems={[...staticMenuItems, ...departmentMenuItems, logoutMenuItem]}
      />
    </View>
  );
};

export default Header;
