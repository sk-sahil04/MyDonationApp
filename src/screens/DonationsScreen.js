// src/screens/DonationsScreen.js
import React, { useEffect, useState, useCallback } from 'react';
import { 
  View, Text, StyleSheet, FlatList, ActivityIndicator, 
  TouchableOpacity, Alert, ScrollView, RefreshControl, Modal 
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { generateDonationPDF, sharePDF, savePDFToDevice, downloadPDF } from '../utils/pdfGenerator';

export default function DonationsScreen() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [donors, setDonors] = useState({});
  const [funds, setFunds] = useState({});
  const [paymentMethods, setPaymentMethods] = useState({});
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState(null);
  const navigation = useNavigation();

  // Fetch all donors
  const fetchDonors = async () => {
    try {
      const token = await SecureStore.getItemAsync('userToken');
      const response = await fetch('https://donation-crm.onrender.com/api/fetch/admin/all', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      const donorsList = data.donors || [];
      
      const donorsMap = {};
      donorsList.forEach(donor => {
        donorsMap[donor._id] = {
          name: `${donor.title || ''} ${donor.firstname || ''} ${donor.lastname || ''}`.trim(),
          donorid: donor.donorid,
          phone: donor.phone,
          email: donor.emailid
        };
      });
      
      setDonors(donorsMap);
      return donorsMap;
    } catch (error) {
      console.log('Error fetching donors:', error);
      return {};
    }
  };

  // Fetch all funds
  const fetchFunds = async () => {
    try {
      const token = await SecureStore.getItemAsync('userToken');
      const response = await fetch('https://donation-crm.onrender.com/api/funds/all', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      const fundsList = data.funds || [];
      
      const fundsMap = {};
      fundsList.forEach(fund => {
        fundsMap[fund._id] = fund.fundname;
      });
      
      setFunds(fundsMap);
      return fundsMap;
    } catch (error) {
      console.log('Error fetching funds:', error);
      return {};
    }
  };

  // Fetch all payment methods
  const fetchPaymentMethods = async () => {
    try {
      const token = await SecureStore.getItemAsync('userToken');
      const response = await fetch('https://donation-crm.onrender.com/api/payment-methods/all', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      const methodsList = data.paymentMethods || [];
      
      const methodsMap = {};
      methodsList.forEach(method => {
        methodsMap[method._id] = method.name;
      });
      
      setPaymentMethods(methodsMap);
      return methodsMap;
    } catch (error) {
      console.log('Error fetching payment methods:', error);
      return {};
    }
  };

  // Get donations
  const getDonations = async () => {
    try {
      const token = await SecureStore.getItemAsync('userToken');
      const response = await fetch('https://donation-crm.onrender.com/api/donations/all', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();
      let donationsList = data.donations || [];

      const processedDonations = donationsList.map(donation => {
        let donorId = donation.donor;
        let donorName = '';
        
        if (typeof donation.donor === 'object' && donation.donor !== null) {
          donorId = donation.donor._id;
          if (donation.donor.firstname) {
            donorName = `${donation.donor.title || ''} ${donation.donor.firstname || ''} ${donation.donor.lastname || ''}`.trim();
          }
        }
        
        let fundId = donation.fund;
        if (typeof donation.fund === 'object' && donation.fund !== null) {
          fundId = donation.fund._id;
        }
        
        let paymentMethodId = donation.paymentMethod;
        if (typeof donation.paymentMethod === 'object' && donation.paymentMethod !== null) {
          paymentMethodId = donation.paymentMethod._id;
        }
        
        return {
          ...donation,
          donorId: donorId,
          fundId: fundId,
          paymentMethodId: paymentMethodId,
          donorNameFromApi: donorName
        };
      });
      
      setDonations(processedDonations);
      
    } catch (error) {
      console.log('Error fetching donations:', error);
      Alert.alert('Error', 'Failed to fetch donations');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Load all data
  const loadAllData = async () => {
    setLoading(true);
    await Promise.all([
      fetchDonors(),
      fetchFunds(),
      fetchPaymentMethods()
    ]);
    await getDonations();
  };

  useFocusEffect(
    useCallback(() => {
      loadAllData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadAllData();
  };

  // Delete Donation
  const handleDelete = (donationMongoId, donationAmount, donorName, donationUniqueId) => {
    Alert.alert(
      "Delete Donation",
      `Are you sure you want to delete this donation of ₹${donationAmount} from ${donorName}?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const token = await SecureStore.getItemAsync('userToken');
              
              const response = await fetch(`https://donation-crm.onrender.com/api/donations/delete/${donationUniqueId}`, {
                method: 'DELETE',
                headers: { 
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json'
                },
              });

              const result = await response.json();
              
              if (response.ok) {
                setDonations(prev => prev.filter(d => d._id !== donationMongoId));
                Alert.alert('Success', 'Donation deleted successfully');
              } else {
                Alert.alert('Error', result.msg || 'Failed to delete donation');
              }
            } catch (error) {
              console.log('Delete error:', error);
              Alert.alert("Error", "Network error. Please try again.");
            }
          }
        }
      ]
    );
  };

  // Print/PDF Handler with options
  const showPrintOptions = (donation) => {
    setSelectedDonation(donation);
    setModalVisible(true);
  };

  const handleGeneratePDF = async (donation, action) => {
    try {
      const donorName = getDonorName(donation);
      const fundName = getFundName(donation);
      const paymentMethodName = getPaymentMethodName(donation);
      
      Alert.alert(
        "Generating PDF",
        "Please wait while we generate your receipt...",
        [{ text: "OK" }]
      );
      
      const pdfPath = await generateDonationPDF(
        donation,
        donorName,
        fundName,
        paymentMethodName
      );
      
      setModalVisible(false);
      
      if (action === 'share') {
        await sharePDF(pdfPath);
      } else if (action === 'save') {
        const fileName = `Donation_Receipt_${donation.donationid || donation._id}`;
        await savePDFToDevice(pdfPath, fileName);
        Alert.alert('Success', 'PDF saved to device successfully!');
      } else if (action === 'download') {
        const fileName = `Donation_Receipt_${donation.donationid || donation._id}`;
        const savedPath = await downloadPDF(pdfPath, fileName);
        Alert.alert('Success', `PDF downloaded to: ${savedPath}`);
      }
    } catch (error) {
      console.error('PDF error:', error);
      Alert.alert("Error", "Failed to generate PDF. Please try again.");
    }
  };

  // WhatsApp Handler
  const handleWhatsApp = async (donation) => {
    try {
      const donorName = getDonorName(donation);
      const fundName = getFundName(donation);
      const paymentMethodName = getPaymentMethodName(donation);
      
      Alert.alert(
        "Generating PDF for WhatsApp",
        "Please wait...",
        [{ text: "OK" }]
      );
      
      const pdfPath = await generateDonationPDF(
        donation,
        donorName,
        fundName,
        paymentMethodName
      );
      
      await sharePDF(pdfPath);
    } catch (error) {
      console.error('WhatsApp error:', error);
      Alert.alert("Error", "Failed to share. Please try again.");
    }
  };

  const getDonorName = (donation) => {
    if (donation.donorNameFromApi) {
      return donation.donorNameFromApi;
    }
    
    if (donation.donorId && donors[donation.donorId]) {
      return donors[donation.donorId].name;
    }
    
    if (typeof donation.donor === 'object' && donation.donor !== null) {
      const name = `${donation.donor.title || ''} ${donation.donor.firstname || ''} ${donation.donor.lastname || ''}`.trim();
      if (name) return name;
    }
    
    return 'Unknown Donor';
  };

  const getFundName = (donation) => {
    if (donation.fundId && funds[donation.fundId]) {
      return funds[donation.fundId];
    }
    
    if (typeof donation.fund === 'object' && donation.fund !== null && donation.fund.fundname) {
      return donation.fund.fundname;
    }
    
    return 'Cash';
  };

  const getPaymentMethodName = (donation) => {
    if (donation.paymentMethodId && paymentMethods[donation.paymentMethodId]) {
      return paymentMethods[donation.paymentMethodId];
    }
    
    if (typeof donation.paymentMethod === 'string') {
      if (paymentMethods[donation.paymentMethod]) {
        return paymentMethods[donation.paymentMethod];
      }
      return donation.paymentMethod;
    }
    
    return 'Cash';
  };

  const renderItem = ({ item }) => (
    <View style={styles.row}>
      <Text style={[styles.cell, styles.name]}>{getDonorName(item)}</Text>
      <Text style={styles.cell}>₹{item.amount}</Text>
      <Text style={styles.cell}>{getFundName(item)}</Text>
      <Text style={styles.cell}>{getPaymentMethodName(item)}</Text>
      <Text style={styles.cell}>
        {item.date ? new Date(item.date).toLocaleDateString() : 'N/A'}
      </Text>
      <View style={[styles.cell, styles.actionCell]}>
        <TouchableOpacity onPress={() => handleEdit(item)}>
          <Ionicons name="create-outline" size={22} color="green" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleDelete(item._id, item.amount, getDonorName(item), item.donationid)}>
          <Ionicons name="trash-outline" size={22} color="red" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => showPrintOptions(item)}>
          <Ionicons name="print-outline" size={22} color="blue" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleWhatsApp(item)}>
          <Ionicons name="logo-whatsapp" size={22} color="#25D366" />
        </TouchableOpacity>
      </View>
    </View>
  );

  const handleEdit = (donation) => {
    navigation.navigate('EditDonation', { donationId: donation._id });
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2196F3" />
        <Text style={styles.loadingText}>Loading donations...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Donations List</Text>
      <Text style={styles.subtitle}>Manage all donations</Text>

      <TouchableOpacity 
        style={styles.addBtn}
        onPress={() => navigation.navigate('AddDonation')}
      >
        <Ionicons name="add-circle-outline" size={20} color="#fff" />
        <Text style={styles.addBtnText}>Add New Donation</Text>
      </TouchableOpacity>

      <ScrollView horizontal showsHorizontalScrollIndicator={true}>
        <View>
          <View style={[styles.row, styles.headerRow]}>
            <Text style={[styles.cell, styles.name, styles.headerText]}>Donor Name</Text>
            <Text style={[styles.cell, styles.headerText]}>Amount</Text>
            <Text style={[styles.cell, styles.headerText]}>Fund</Text>
            <Text style={[styles.cell, styles.headerText]}>Method</Text>
            <Text style={[styles.cell, styles.headerText]}>Date</Text>
            <Text style={[styles.cell, styles.actionCell, styles.headerText]}>Actions</Text>
          </View>

          <FlatList
            data={donations}
            keyExtractor={(item) => item._id?.toString() || Math.random().toString()}
            renderItem={renderItem}
            scrollEnabled={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="document-text-outline" size={50} color="#ccc" />
                <Text style={styles.emptyText}>No donations found</Text>
                <TouchableOpacity 
                  style={styles.emptyAddBtn}
                  onPress={() => navigation.navigate('AddDonation')}
                >
                  <Text style={styles.emptyAddBtnText}>+ Add Your First Donation</Text>
                </TouchableOpacity>
              </View>
            }
          />
        </View>
      </ScrollView>

      {donations.length > 0 && (
        <View style={styles.summaryContainer}>
          <Text style={styles.summaryTitle}>Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Donations:</Text>
            <Text style={styles.summaryValue}>{donations.length}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Amount:</Text>
            <Text style={styles.summaryValue}>
              ₹{donations.reduce((sum, d) => sum + (parseFloat(d.amount) || 0), 0).toLocaleString()}
            </Text>
          </View>
        </View>
      )}

      {/* PDF Options Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>PDF Options</Text>
            <Text style={styles.modalSubtitle}>Choose an option for the receipt</Text>
            
            <TouchableOpacity 
              style={styles.modalOption}
              onPress={() => handleGeneratePDF(selectedDonation, 'share')}
            >
              <Ionicons name="share-outline" size={24} color="#2196F3" />
              <Text style={styles.modalOptionText}>Share PDF</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.modalOption}
              onPress={() => handleGeneratePDF(selectedDonation, 'save')}
            >
              <Ionicons name="save-outline" size={24} color="#4CAF50" />
              <Text style={styles.modalOptionText}>Save to Device</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.modalOption}
              onPress={() => handleGeneratePDF(selectedDonation, 'download')}
            >
              <Ionicons name="download-outline" size={24} color="#FF9800" />
              <Text style={styles.modalOptionText}>Download PDF</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.modalCancelButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    padding: 10, 
    backgroundColor: '#f5f5f5' 
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5'
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666'
  },
  title: { 
    fontSize: 28, 
    fontWeight: 'bold', 
    textAlign: 'center',
    marginBottom: 5,
    color: '#333'
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    color: '#666',
    marginBottom: 15
  },
  addBtn: { 
    backgroundColor: '#2196F3', 
    padding: 12, 
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  addBtnText: { 
    color: '#fff', 
    fontWeight: 'bold',
    marginLeft: 8,
    fontSize: 16
  },
  row: { 
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
    minHeight: 50,
    alignItems: 'center'
  },
  headerRow: { 
    backgroundColor: '#2196F3',
    borderBottomWidth: 2,
    borderColor: '#1976D2',
  },
  headerText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14
  },
  cell: { 
    minWidth: 130,
    paddingHorizontal: 10,
    paddingVertical: 12,
    fontSize: 14,
    color: '#333'
  },
  name: { 
    minWidth: 180,
    fontWeight: '600'
  },
  actionCell: {
    minWidth: 200,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center'
  },
  emptyContainer: {
    padding: 50,
    alignItems: 'center',
    justifyContent: 'center'
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 10,
    marginBottom: 20
  },
  emptyAddBtn: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8
  },
  emptyAddBtnText: {
    color: '#fff',
    fontWeight: 'bold'
  },
  summaryContainer: {
    backgroundColor: '#fff',
    marginTop: 15,
    padding: 15,
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5
  },
  summaryLabel: {
    fontSize: 16,
    color: '#666'
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3'
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    width: '80%',
    maxWidth: 350,
    alignItems: 'center'
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center'
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    width: '100%',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0'
  },
  modalOptionText: {
    fontSize: 16,
    marginLeft: 15,
    color: '#333'
  },
  modalCancelButton: {
    marginTop: 15,
    padding: 12,
    width: '100%',
    backgroundColor: '#f44336',
    borderRadius: 8,
    alignItems: 'center'
  },
  modalCancelText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold'
  }
});