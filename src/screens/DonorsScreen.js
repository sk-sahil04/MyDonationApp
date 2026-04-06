import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  ScrollView,
} from "react-native";
import * as SecureStore from "expo-secure-store";

export default function DonorsScreen({ navigation }) {
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch donors
  const getDonors = async () => {
    setLoading(true);
    try {
      const token = await SecureStore.getItemAsync("userToken");
      // console.log("Fetching donors with token:", token);

      const response = await fetch(
        "https://donation-crm.onrender.com/api/fetch/admin/all",
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // console.log("Fetch status:", response.status);
      const text = await response.text();
      // console.log("Raw fetch response:", text);

      let data;
      try {
        data = JSON.parse(text);
        // console.log("Parsed fetch JSON:", data);
      } catch {
        // console.warn("Failed to parse JSON, fallback to empty donors");
        data = { donors: [] };
      }

      setDonors(data.donors || []);
    } catch (error) {
      // console.error("Error fetching donors:", error);
      Alert.alert("Error", "Donors fetch failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", getDonors);
    return unsubscribe;
  }, [navigation]);

  // Delete donor
  const handleDelete = (id) => {
    const donor = donors.find((d) => d._id === id);
    if (donor?.status === 2) {
      Alert.alert("Blocked", "Cannot delete donor with status 2 (super admin)");
      return;
    }

    Alert.alert("Delete Donor", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            const token = await SecureStore.getItemAsync("userToken");
            // console.log("Sending DELETE request for donor ID:", id);

            const response = await fetch(
              `https://donation-crm.onrender.com/api/fetch/admin/delete/${id}`,
              {
                method: "PUT",
                headers: { Authorization: `Bearer ${token}` },
              }
            );

            // console.log("DELETE status:", response.status);
            const text = await response.text();
            // console.log("Raw DELETE response:", text);

            let data;
            try {
              data = JSON.parse(text);
              // console.log("Parsed DELETE JSON:", data);
            } catch (err) {
              console.warn("Failed to parse DELETE JSON, fallback to text", err);
              data = { msg: text };
            }

            if (response.ok) {
              setDonors((prev) => prev.filter((d) => d._id !== id));
              Alert.alert("Success", data.msg || "Donor deleted successfully");
            } else {
              Alert.alert("Error", data.msg || `Delete failed (status ${response.status})`);
            }
          } catch (error) {
            console.error("Delete Error:", error);
            Alert.alert("Error", "Something went wrong during delete");
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={styles.row}>
      <Text style={[styles.cell, styles.name]}>
        {item.firstname} {item.lastname}
      </Text>
      <Text style={styles.cell}>{item.emailid}</Text>
      <Text style={styles.cell}>{item.phone}</Text>
      <Text style={styles.cell}>{item.city}</Text>
      <Text style={styles.cell}>{item.address}</Text>
      <Text style={styles.cell}>{item.idtype}</Text>
      <Text style={styles.cell}>{item.idnumber}</Text>

      <TouchableOpacity
        style={[styles.actionBtn, { backgroundColor: "orange" }]}
        onPress={() => navigation.navigate("AddDonor", { donor: item })}
      >
        <Text style={styles.btnText}>Edit</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.actionBtn, { backgroundColor: "red" }]}
        onPress={() => handleDelete(item._id)}
      >
        <Text style={styles.btnText}>Delete</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Donors List</Text>

      <TouchableOpacity
        style={styles.addBtn}
        onPress={() => navigation.navigate("AddDonor")}
      >
        <Text style={styles.addBtnText}>+ Add New Donor</Text>
      </TouchableOpacity>

      <ScrollView horizontal>
        <View>
          <View style={[styles.row, styles.header]}>
            <Text style={[styles.cell, styles.name]}>Name</Text>
            <Text style={styles.cell}>Email</Text>
            <Text style={styles.cell}>Phone</Text>
            <Text style={styles.cell}>City</Text>
            <Text style={styles.cell}>Address</Text>
            <Text style={styles.cell}>ID Type</Text>
            <Text style={styles.cell}>ID Number</Text>
            <Text style={styles.cell}>Action</Text>
          </View>

          <FlatList
            data={donors}
            keyExtractor={(item) => item._id}
            renderItem={renderItem}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 10 },
  title: { fontSize: 22, fontWeight: "bold", textAlign: "center" },
  addBtn: {
    backgroundColor: "#2196F3",
    padding: 10,
    marginVertical: 10,
    borderRadius: 6,
    alignSelf: "center",
  },
  addBtnText: { color: "#fff", fontWeight: "bold" },

  row: { flexDirection: "row", borderBottomWidth: 1, padding: 8 },
  header: { backgroundColor: "#eee" },

  cell: { minWidth: 100 },
  name: { minWidth: 150, fontWeight: "bold" },

  actionBtn: { padding: 5, borderRadius: 5, marginRight: 5 },
  btnText: { color: "#fff" },

  center: { flex: 1, justifyContent: "center", alignItems: "center" },
});