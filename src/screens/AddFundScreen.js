import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import * as SecureStore from "expo-secure-store";

export default function AddFundScreen({ navigation }) {
  const [fundName, setFundName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!fundName.trim()) {
      Alert.alert("Error", "Fund name is required");
      return;
    }

    setLoading(true);

    try {
      const token = await SecureStore.getItemAsync("userToken");

      const res = await fetch("https://donation-crm.onrender.com/api/funds/add", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fundname: fundName }),
      });

      const text = await res.text(); // read raw response first
      console.log("Raw response:", text);

      let data;
      try {
        data = JSON.parse(text); // parse JSON if possible
      } catch {
        Alert.alert("Error", "Server returned unexpected response");
        return;
      }

      if (res.status === 201) {
        Alert.alert("Success", "Fund added successfully");
        navigation.goBack();
      } else {
        Alert.alert("Error", data.msg || "Failed to add fund");
      }
    } catch (err) {
      console.log(err);
      Alert.alert("Error", "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Add New Fund</Text>

      <Text style={styles.label}>Fund Name</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter fund name"
        value={fundName}
        onChangeText={setFundName}
      />

      <TouchableOpacity
        style={[styles.button, loading && { opacity: 0.6 }]}
        onPress={handleSubmit}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? "Saving..." : "Add Fund"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: "#fff", flexGrow: 1 },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  label: { fontSize: 16, marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 5,
    padding: 10,
    marginBottom: 15,
  },
  button: {
    backgroundColor: "#2196F3",
    padding: 15,
    borderRadius: 5,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
});