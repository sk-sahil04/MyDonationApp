import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import * as SecureStore from "expo-secure-store";

export default function FundsScreen({ navigation }) {
  const [funds, setFunds] = useState([]);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch funds from API
  const fetchFunds = async () => {
    try {
      const token = await SecureStore.getItemAsync("userToken");
      const res = await fetch("https://donation-crm.onrender.com/api/funds/all", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.funds) setFunds(data.funds);
      else setFunds([]);
    } catch (err) {
      console.log(err);
      Alert.alert("Error", "Failed to fetch funds");
    }
  };

  // Fetch donations from API
  const fetchDonations = async () => {
    try {
      const token = await SecureStore.getItemAsync("userToken");
      const res = await fetch("https://donation-crm.onrender.com/api/donations/all", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.donations) setDonations(data.donations);
      else setDonations([]);
    } catch (err) {
      console.log(err);
      Alert.alert("Error", "Failed to fetch donations");
    }
  };

  // Calculate total amount for a specific fund
  const calculateTotalAmount = (fundId) => {
    let total = 0;
    
    donations.forEach(donation => {
      // Check if donation fund matches the fund id
      let donationFundId = donation.fund;
      
      // If fund is an object, extract the _id
      if (typeof donation.fund === 'object' && donation.fund !== null) {
        donationFundId = donation.fund._id;
      }
      
      // If fund ids match, add the amount
      if (donationFundId === fundId) {
        total += parseFloat(donation.amount) || 0;
      }
    });
    
    return total;
  };

  // Load all data
  const loadData = async () => {
    setLoading(true);
    await fetchFunds();
    await fetchDonations();
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const renderItem = ({ item }) => {
    const totalAmount = calculateTotalAmount(item._id);
    
    return (
      <View style={styles.row}>
        <Text style={[styles.cell, styles.name]}>{item.fundname}</Text>
        <Text style={styles.cell}>₹{totalAmount.toLocaleString()}</Text>
        <TouchableOpacity
          style={styles.moreBtn}
          onPress={() => navigation.navigate("FundDetails", { fundId: item._id, fundName: item.fundname })}
        >
          <Text style={styles.btnText}>More</Text>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="blue" />
      </View>
    );
  }

  // Calculate grand total
  const grandTotal = funds.reduce((total, fund) => {
    return total + calculateTotalAmount(fund._id);
  }, 0);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Funds Management</Text>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => navigation.navigate("AddFund")}
      >
        <Text style={styles.addBtnText}>+ Add New Fund</Text>
      </TouchableOpacity>

      <ScrollView horizontal>
        <View>
          {/* Table Header */}
          <View style={[styles.row, styles.headerRow]}>
            <Text style={[styles.cell, styles.name]}>Fund Name</Text>
            <Text style={styles.cell}>Total Amount</Text>
            <Text style={[styles.cell, styles.actionCell]}>Action</Text>
          </View>

          <FlatList
            data={funds}
            keyExtractor={(item) => item._id.toString()}
            renderItem={renderItem}
            ListEmptyComponent={
              <Text style={{ textAlign: "center", marginTop: 20 }}>
                No funds found
              </Text>
            }
          />
        </View>
      </ScrollView>

      {/* Grand Total Section */}
      {funds.length > 0 && (
        <View style={styles.totalContainer}>
          <Text style={styles.totalLabel}>Grand Total:</Text>
          <Text style={styles.totalAmount}>₹{grandTotal.toLocaleString()}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 10, backgroundColor: "#fff" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { 
    fontSize: 24, 
    fontWeight: "bold", 
    marginBottom: 5, 
    textAlign: "center",
    color: "#333"
  },

  addButton: {
    backgroundColor: "#4CAF50",
    padding: 12,
    marginBottom: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  addBtnText: { color: "#fff", fontWeight: "bold", fontSize: 16 },

  row: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
  },
  headerRow: { 
    backgroundColor: "#2196F3", 
    borderBottomWidth: 2,
    borderColor: "#1976D2"
  },
  cell: { 
    minWidth: 130, 
    paddingHorizontal: 10,
    fontSize: 14,
  },
  name: { 
    minWidth: 160, 
    fontWeight: "bold",
    color: "#333"
  },
  actionCell: { 
    minWidth: 100, 
    flexDirection: "row", 
    justifyContent: "center" 
  },

  moreBtn: { 
    backgroundColor: "#2196F3", 
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: 5,
    alignItems: "center"
  },
  btnText: { color: "#fff", fontWeight: "bold" },
  
  totalContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 15,
    padding: 15,
    backgroundColor: "#f0f0f0",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#4CAF50",
  },
});