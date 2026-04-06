// src/screens/EditDonationScreen.js
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as SecureStore from "expo-secure-store";
import { Picker } from "@react-native-picker/picker";

export default function EditDonationScreen({ route, navigation }) {
  const { donationId } = route.params;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [donors, setDonors] = useState([]);
  const [donor, setDonor] = useState("");
  const [amount, setAmount] = useState("");
  const [fund, setFund] = useState("");
  const [fundsList, setFundsList] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentMethodsList, setPaymentMethodsList] = useState([]);
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [donationUniqueId, setDonationUniqueId] = useState("");

  // Fetch donation details
  const fetchDonationDetails = async () => {
    try {
      const token = await SecureStore.getItemAsync("userToken");
      const response = await fetch(`https://donation-crm.onrender.com/api/donations/all`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();
      const donationsList = data.donations || [];
      const donation = donationsList.find(d => d._id === donationId);
      
      if (donation) {
        let donorId = donation.donor;
        if (typeof donation.donor === 'object' && donation.donor !== null) {
          donorId = donation.donor._id;
        }
        
        let fundId = donation.fund;
        if (typeof donation.fund === 'object' && donation.fund !== null) {
          fundId = donation.fund._id;
        }
        
        let paymentMethodId = donation.paymentMethod;
        if (typeof donation.paymentMethod === 'object' && donation.paymentMethod !== null) {
          paymentMethodId = donation.paymentMethod._id;
        }
        
        setDonor(donorId);
        setAmount(donation.amount.toString());
        setFund(fundId);
        setPaymentMethod(paymentMethodId);
        setDate(new Date(donation.date));
        setDonationUniqueId(donation.donationid); // This is the donationid field
      } else {
        Alert.alert("Error", "Donation not found");
        navigation.goBack();
      }
    } catch (error) {
      console.log('Error fetching donation:', error);
      Alert.alert('Error', 'Failed to load donation details');
    }
  };

  const fetchDonors = async () => {
    try {
      const token = await SecureStore.getItemAsync("userToken");
      const response = await fetch("https://donation-crm.onrender.com/api/fetch/admin/all", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      const donorList = data.donors || [];
      setDonors(donorList);
    } catch (error) {
      console.log(error);
    }
  };

  const fetchFunds = async () => {
    try {
      const token = await SecureStore.getItemAsync("userToken");
      const response = await fetch("https://donation-crm.onrender.com/api/funds/all", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      const fundsArray = data.funds || [];
      setFundsList(fundsArray);
    } catch (error) {
      console.log(error);
    }
  };

  const fetchPaymentMethods = async () => {
    try {
      const token = await SecureStore.getItemAsync("userToken");
      const response = await fetch("https://donation-crm.onrender.com/api/payment-methods/all", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      const methodsArray = data.paymentMethods || [];
      setPaymentMethodsList(methodsArray);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([
        fetchDonors(),
        fetchFunds(),
        fetchPaymentMethods(),
        fetchDonationDetails()
      ]);
      setLoading(false);
    };
    loadData();
  }, []);

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDate(selectedDate);
    }
  };

  // Update donation using donationid (backend expects donationid)
  const handleUpdate = async () => {
    if (!donor || !amount || !fund || !paymentMethod) {
      Alert.alert("Error", "All fields are required");
      return;
    }

    setSaving(true);

    try {
      const token = await SecureStore.getItemAsync("userToken");
      
      const updateData = {
        donor: donor,
        date: date.toISOString(),
        amount: parseFloat(amount),
        fund: fund,
        paymentMethod: paymentMethod,
      };
      
      console.log("Updating donation with donationid:", donationUniqueId);
      console.log("Update data:", updateData);
      
      // Backend এ donationid দিয়ে আপডেট করছে
      const response = await fetch(`https://donation-crm.onrender.com/api/donations/update/${donationUniqueId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      });

      const data = await response.json();
      console.log("Update response:", data);

      if (response.ok) {
        Alert.alert("Success", "Donation updated successfully", [
          { text: "OK", onPress: () => navigation.goBack() }
        ]);
      } else {
        Alert.alert("Error", data.msg || data.message || "Failed to update donation");
      }
    } catch (err) {
      console.log("Error:", err);
      Alert.alert("Error", "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2196F3" />
        <Text>Loading donation details...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Edit Donation</Text>
      <Text style={styles.subtitle}>Donation ID: {donationUniqueId}</Text>

      <Text style={styles.label}>Donor</Text>
      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={donor}
          onValueChange={(itemValue) => setDonor(itemValue)}
        >
          {donors.map((d) => (
            <Picker.Item
              key={d._id}
              label={`${d.title || ""} ${d.firstname || ""} ${d.lastname || ""}`.trim()}
              value={d._id}
            />
          ))}
        </Picker>
      </View>

      <Text style={styles.label}>Amount (₹)</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter amount"
        value={amount}
        onChangeText={setAmount}
        keyboardType="numeric"
      />

      <Text style={styles.label}>Fund</Text>
      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={fund}
          onValueChange={(itemValue) => setFund(itemValue)}
        >
          {fundsList.map((f) => (
            <Picker.Item
              key={f._id}
              label={f.fundname}
              value={f._id}
            />
          ))}
        </Picker>
      </View>

      <Text style={styles.label}>Payment Method</Text>
      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={paymentMethod}
          onValueChange={(itemValue) => setPaymentMethod(itemValue)}
        >
          {paymentMethodsList.map((pm) => (
            <Picker.Item
              key={pm._id}
              label={pm.name}
              value={pm._id}
            />
          ))}
        </Picker>
      </View>

      <Text style={styles.label}>Date</Text>
      <TouchableOpacity
        style={styles.input}
        onPress={() => setShowDatePicker(true)}
      >
        <Text>{date.toDateString()}</Text>
      </TouchableOpacity>

      {showDatePicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}

      <TouchableOpacity
        style={[styles.button, saving && styles.buttonDisabled]}
        onPress={handleUpdate}
        disabled={saving}
      >
        <Text style={styles.buttonText}>
          {saving ? "Updating..." : "Update Donation"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.cancelButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.cancelButtonText}>Cancel</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { 
    padding: 20, 
    backgroundColor: "#fff", 
    flexGrow: 1 
  },
  center: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center" 
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 5,
    textAlign: "center",
    color: "#333",
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    color: "#666",
    marginBottom: 20,
  },
  label: { 
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 5,
    color: "#555",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
    backgroundColor: "#f9f9f9",
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    marginBottom: 15,
    backgroundColor: "#f9f9f9",
  },
  button: {
    backgroundColor: "#4CAF50",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  cancelButton: {
    backgroundColor: "#f44336",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  cancelButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});