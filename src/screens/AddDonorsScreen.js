// frontend/screens/AddDonorScreen.js
import React, { useState } from "react";
import {
  View, Text, TextInput, StyleSheet,
  TouchableOpacity, Alert, ScrollView
} from "react-native";
import * as SecureStore from "expo-secure-store";

export default function AddDonorScreen({ navigation, route }) {
  const editingDonor = route.params?.donor;

  const [form, setForm] = useState({
    title: editingDonor?.title || "",
    firstname: editingDonor?.firstname || "",
    lastname: editingDonor?.lastname || "",
    emailid: editingDonor?.emailid || "",
    phone: editingDonor?.phone || "",
    city: editingDonor?.city || "",
    address: editingDonor?.address || "",
    idtype: editingDonor?.idtype || "",
    idnumber: editingDonor?.idnumber || "",
    password: editingDonor ? "" : "123456", // edit হলে password খালি
  });

  const handleChange = (key, value) => setForm({ ...form, [key]: value });

  const handleSubmit = async () => {
    if (!form.title) return Alert.alert("Error", "Title select করুন");
    if (!form.idtype || !form.idnumber) return Alert.alert("Error", "ID type & number দিন");

    try {
      const token = await SecureStore.getItemAsync("userToken");
      const url = editingDonor
        ? `https://donation-crm.onrender.com/api/fetch/admin/update/${editingDonor._id}`
        : "https://donation-crm.onrender.com/api/auth/registerdonor";
      const method = editingDonor ? "PUT" : "POST";

      // password শুধু update হলে পাঠাবো
      const payload = { ...form };
      if (editingDonor && !form.password) delete payload.password;

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert("Success", editingDonor ? "Donor Updated" : "Donor Added");
        navigation.goBack();
      } else {
        Alert.alert("Error", data.msg || "Failed");
      }
    } catch (error) {
      Alert.alert("Error", "কিছু সমস্যা হয়েছে");
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{editingDonor ? "Edit Donor" : "Add Donor"}</Text>

      {/* Title */}
      <Text style={styles.label}>Select Title</Text>
      <View style={styles.selectContainer}>
        {["Mr", "Mrs", "Miss", "Dr"].map((item) => (
          <TouchableOpacity
            key={item}
            style={[styles.option, form.title === item && styles.selected]}
            onPress={() => handleChange("title", item)}
          >
            <Text>{item}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Normal Inputs */}
      <TextInput placeholder="First Name" style={styles.input}
        value={form.firstname} onChangeText={(t) => handleChange("firstname", t)} />
      <TextInput placeholder="Last Name" style={styles.input}
        value={form.lastname} onChangeText={(t) => handleChange("lastname", t)} />
      <TextInput placeholder="Email" style={styles.input}
        value={form.emailid} onChangeText={(t) => handleChange("emailid", t)} />
      <TextInput placeholder="Phone" style={styles.input}
        value={form.phone} onChangeText={(t) => handleChange("phone", t)} />
      <TextInput placeholder="City" style={styles.input}
        value={form.city} onChangeText={(t) => handleChange("city", t)} />
      <TextInput placeholder="Address" style={styles.input}
        value={form.address} onChangeText={(t) => handleChange("address", t)} />

      {/* ID Type */}
      <Text style={styles.label}>Select ID Type</Text>
      <View style={styles.selectContainer}>
        {["PAN", "AADHAR"].map((item) => (
          <TouchableOpacity
            key={item}
            style={[styles.option, form.idtype === item && styles.selected]}
            onPress={() => handleChange("idtype", item)}
          >
            <Text>{item}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Conditional ID Input */}
      {form.idtype && (
        <TextInput
          placeholder={`Enter ${form.idtype} Number`}
          style={styles.input}
          keyboardType={form.idtype === "AADHAR" ? "numeric" : "default"}
          value={form.idnumber}
          onChangeText={(t) => handleChange("idnumber", t)}
        />
      )}

      {/* Submit */}
      <TouchableOpacity style={styles.btn} onPress={handleSubmit}>
        <Text style={styles.btnText}>Submit</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 22, textAlign: "center", marginBottom: 20 },
  input: { borderWidth: 1, padding: 10, marginBottom: 12, borderRadius: 5 },
  label: { fontWeight: "bold", marginBottom: 5 },
  selectContainer: { flexDirection: "row", flexWrap: "wrap", marginBottom: 15 },
  option: { borderWidth: 1, padding: 10, marginRight: 10, marginBottom: 10, borderRadius: 5 },
  selected: { backgroundColor: "#4CAF50" },
  btn: { backgroundColor: "green", padding: 12, alignItems: "center", borderRadius: 5 },
  btnText: { color: "#fff", fontWeight: "bold" },
});