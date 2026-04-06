// src/screens/AddDonationScreen.js
import React, { useState, useEffect, useCallback } from "react";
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
import { useFocusEffect } from "@react-navigation/native";

export default function AddDonationScreen({ navigation }) {
  const [donors, setDonors] = useState([]);
  const [donor, setDonor] = useState("");
  const [amount, setAmount] = useState("");
  const [fund, setFund] = useState("");
  const [fundsList, setFundsList] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentMethodsList, setPaymentMethodsList] = useState([]);
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [loading, setLoading] = useState(false);
  const [donorsLoading, setDonorsLoading] = useState(true);
  const [fundsLoading, setFundsLoading] = useState(true);
  const [paymentMethodsLoading, setPaymentMethodsLoading] = useState(true);

  const fetchDonors = async () => {
    try {
      const token = await SecureStore.getItemAsync("userToken");

      const res = await fetch("https://donation-crm.onrender.com/api/fetch/admin/all", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      const donorList = data.donors || data || [];

      setDonors(donorList);

      if (donorList.length > 0) {
        setDonor(donorList[0]._id);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to fetch donors");
    } finally {
      setDonorsLoading(false);
    }
  };

  const fetchFunds = async () => {
    try {
      const token = await SecureStore.getItemAsync("userToken");

      const res = await fetch("https://donation-crm.onrender.com/api/funds/all", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      const fundsArray = data.funds || data || [];

      setFundsList(fundsArray);

      if (fundsArray.length > 0) {
        setFund(fundsArray[0]._id || fundsArray[0].id);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to fetch funds");
    } finally {
      setFundsLoading(false);
    }
  };

  const fetchPaymentMethods = async () => {
    try {
      const token = await SecureStore.getItemAsync("userToken");

      const res = await fetch("https://donation-crm.onrender.com/api/payment-methods/all", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      const methodsArray = data.paymentMethods || data || [];

      setPaymentMethodsList(methodsArray);

      if (methodsArray.length > 0) {
        setPaymentMethod(methodsArray[0]._id || methodsArray[0].id);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to fetch payment methods");
    } finally {
      setPaymentMethodsLoading(false);
    }
  };

  useEffect(() => {
    fetchDonors();
    fetchFunds();
    fetchPaymentMethods();
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchDonors();
      fetchFunds();
      fetchPaymentMethods();
    }, [])
  );

  const handleSubmit = async () => {
    if (!donor || !amount || !fund || !paymentMethod) {
      Alert.alert("Error", "All fields are required");
      return;
    }

    setLoading(true);

    try {
      const token = await SecureStore.getItemAsync("userToken");

      const res = await fetch("https://donation-crm.onrender.com/api/donations/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          donor,
          date,
          amount: parseFloat(amount),
          fund,
          paymentMethod,
        }),
      });

      const data = await res.json();

      if (res.status === 201) {
        Alert.alert("Success", "Donation added successfully");
        navigation.goBack();
      } else {
        Alert.alert("Error", data.msg || "Failed");
      }
    } catch (err) {
      Alert.alert("Error", "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (donorsLoading || fundsLoading || paymentMethodsLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="blue" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Add New Donation</Text>

      <Text style={styles.label}>Donor</Text>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={donor} onValueChange={setDonor}>
          {donors.map((d) => (
            <Picker.Item
              key={d._id}
              label={`${d.firstname} ${d.lastname}`}
              value={d._id}
            />
          ))}
        </Picker>
      </View>

      <Text style={styles.label}>Amount</Text>
      <TextInput
        style={styles.input}
        value={amount}
        onChangeText={setAmount}
        keyboardType="numeric"
      />

      <Text style={styles.label}>Fund</Text>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={fund} onValueChange={setFund}>
          {fundsList.map((f) => (
            <Picker.Item
              key={f._id || f.id}
              label={f.fundname}
              value={f._id || f.id}
            />
          ))}
        </Picker>
      </View>

      <Text style={styles.label}>Payment Method</Text>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={paymentMethod} onValueChange={setPaymentMethod}>
          {paymentMethodsList.map((pm) => (
            <Picker.Item
              key={pm._id || pm.id}
              label={pm.name}
              value={pm._id || pm.id}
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
          onValueChange={(selectedDate) => {
            if (selectedDate) setDate(selectedDate);
          }}
          onDismiss={() => setShowDatePicker(false)}
        />
      )}

      <TouchableOpacity style={styles.button} onPress={handleSubmit}>
        <Text style={styles.buttonText}>Add Donation</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 22, fontWeight: "bold", marginBottom: 20 },
  label: { marginBottom: 5 },
  input: { borderWidth: 1, padding: 10, marginBottom: 15 },
  pickerContainer: { borderWidth: 1, marginBottom: 15 },
  button: { backgroundColor: "blue", padding: 15 },
  buttonText: { color: "#fff", textAlign: "center" },
});