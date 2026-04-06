// src/screens/HomeScreen.js
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

export default function HomeScreen({ navigation, setUserToken }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalDonors: 0,
    totalFunds: 0,
    totalDonations: 0,
    totalAmount: 0,
  });
  const [recentDonations, setRecentDonations] = useState([]);
  const [topFunds, setTopFunds] = useState([]);
  const [recentDonors, setRecentDonors] = useState([]);
  const [fundsMap, setFundsMap] = useState({}); // ফান্ড আইডি ও নামের ম্যাপিং

  // Fetch funds and create mapping
  const fetchFundsMapping = async () => {
    try {
      const token = await SecureStore.getItemAsync('userToken');
      const fundsRes = await fetch('https://donation-crm.onrender.com/api/funds/all', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const fundsData = await fundsRes.json();
      const funds = fundsData.funds || [];
      
      // Create a map of fund id to fund name
      const map = {};
      funds.forEach(fund => {
        map[fund._id] = fund.fundname;
      });
      
      setFundsMap(map);
      return map;
    } catch (error) {
      console.log('Error fetching funds:', error);
      return {};
    }
  };

  // Fetch dashboard data
  const fetchDashboardData = async () => {
    try {
      const token = await SecureStore.getItemAsync('userToken');
      
      // First fetch funds mapping
      const fundsMapping = await fetchFundsMapping();
      
      // Fetch donors
      const donorsRes = await fetch('https://donation-crm.onrender.com/api/fetch/admin/all', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const donorsData = await donorsRes.json();
      const donors = donorsData.donors || [];
      
      // Fetch donations
      const donationsRes = await fetch('https://donation-crm.onrender.com/api/donations/all', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const donationsData = await donationsRes.json();
      let donations = donationsData.donations || [];
      
      // Process donations to get donor names and fund names
      const processedDonations = donations.map(donation => {
        // Get donor name
        let donorName = 'Unknown';
        if (typeof donation.donor === 'object' && donation.donor !== null) {
          donorName = `${donation.donor.title || ''} ${donation.donor.firstname || ''} ${donation.donor.lastname || ''}`.trim();
          if (!donorName) donorName = donation.donor.emailid || 'Unknown';
        } else if (typeof donation.donor === 'string') {
          donorName = 'Unknown Donor';
        }
        
        // Get fund ID and name
        let fundId = null;
        let fundName = 'Unknown';
        
        if (typeof donation.fund === 'object' && donation.fund !== null) {
          fundId = donation.fund._id;
          fundName = donation.fund.fundname || fundsMapping[fundId] || 'Unknown';
        } else if (typeof donation.fund === 'string') {
          fundId = donation.fund;
          fundName = fundsMapping[fundId] || 'Unknown';
        }
        
        return {
          ...donation,
          donorName,
          fundId,
          fundName,
          amount: parseFloat(donation.amount) || 0
        };
      });
      
      // Calculate total amount
      const totalAmount = processedDonations.reduce((sum, d) => sum + d.amount, 0);
      
      // Get recent donations (last 5)
      const recent = [...processedDonations]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);
      
      // Calculate top funds by donation amount using proper fund names
      const fundAmounts = {};
      processedDonations.forEach(donation => {
        const name = donation.fundName;
        if (name && name !== 'Unknown') {
          fundAmounts[name] = (fundAmounts[name] || 0) + donation.amount;
        }
      });
      
      const topFundsList = Object.entries(fundAmounts)
        .map(([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 3);
      
      // Get recent donors (last 5)
      const recentDonorsList = donors.slice(0, 5).map(donor => ({
        name: `${donor.title || ''} ${donor.firstname || ''} ${donor.lastname || ''}`.trim() || donor.emailid,
        email: donor.emailid,
        phone: donor.phone
      }));
      
      setStats({
        totalDonors: donors.length,
        totalFunds: Object.keys(fundsMapping).length,
        totalDonations: processedDonations.length,
        totalAmount: totalAmount,
      });
      
      setRecentDonations(recent);
      setTopFunds(topFundsList);
      setRecentDonors(recentDonorsList);
      
    } catch (error) {
      console.log('Error fetching dashboard data:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const handleLogout = async () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            await SecureStore.deleteItemAsync('userToken');
            setUserToken(null);
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2196F3" />
        <Text style={styles.loadingText}>Loading Dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome Back!</Text>
          <Text style={styles.subGreeting}>Here's your donation summary</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={24} color="#f44336" />
        </TouchableOpacity>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={[styles.statCard, styles.statCard1]}>
          <Ionicons name="people-outline" size={32} color="#fff" />
          <Text style={styles.statNumber}>{stats.totalDonors}</Text>
          <Text style={styles.statLabel}>Total Donors</Text>
        </View>
        
        <View style={[styles.statCard, styles.statCard2]}>
          <Ionicons name="cash-outline" size={32} color="#fff" />
          <Text style={styles.statNumber}>₹{stats.totalAmount.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Total Amount</Text>
        </View>
        
        <View style={[styles.statCard, styles.statCard3]}>
          <Ionicons name="gift-outline" size={32} color="#fff" />
          <Text style={styles.statNumber}>{stats.totalDonations}</Text>
          <Text style={styles.statLabel}>Donations</Text>
        </View>
        
        <View style={[styles.statCard, styles.statCard4]}>
          <Ionicons name="folder-outline" size={32} color="#fff" />
          <Text style={styles.statNumber}>{stats.totalFunds}</Text>
          <Text style={styles.statLabel}>Active Funds</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsContainer}>
          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={() => navigation.navigate('AddDonation')}
          >
            <Ionicons name="add-circle-outline" size={32} color="#4CAF50" />
            <Text style={styles.actionText}>Add Donation</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={() => navigation.navigate('AddDonor')}
          >
            <Ionicons name="person-add-outline" size={32} color="#2196F3" />
            <Text style={styles.actionText}>Add Donor</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={() => navigation.navigate('AddFund')}
          >
            <Ionicons name="folder-open-outline" size={32} color="#FF9800" />
            <Text style={styles.actionText}>Add Fund</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Recent Donations */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Donations</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Donations')}>
            <Text style={styles.viewAll}>View All</Text>
          </TouchableOpacity>
        </View>
        
        {recentDonations.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No donations yet</Text>
          </View>
        ) : (
          recentDonations.map((donation, index) => (
            <View key={index} style={styles.activityItem}>
              <View style={styles.activityIcon}>
                <Ionicons name="heart" size={20} color="#4CAF50" />
              </View>
              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>{donation.donorName}</Text>
                <Text style={styles.activitySubtitle}>
                  {donation.fundName} • {new Date(donation.date).toLocaleDateString()}
                </Text>
              </View>
              <Text style={styles.activityAmount}>₹{donation.amount.toLocaleString()}</Text>
            </View>
          ))
        )}
      </View>

      {/* Top Funds */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Top Funds</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Funds')}>
            <Text style={styles.viewAll}>View All</Text>
          </TouchableOpacity>
        </View>
        
        {topFunds.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No fund data available</Text>
          </View>
        ) : (
          topFunds.map((fund, index) => (
            <View key={index} style={styles.fundItem}>
              <View style={styles.fundRank}>
                <Text style={styles.rankNumber}>{index + 1}</Text>
              </View>
              <View style={styles.fundInfo}>
                <Text style={styles.fundName}>{fund.name}</Text>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${Math.min((fund.amount / stats.totalAmount) * 100, 100)}%` }]} />
                </View>
              </View>
              <Text style={styles.fundAmount}>₹{fund.amount.toLocaleString()}</Text>
            </View>
          ))
        )}
      </View>

      {/* Recent Donors */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Donors</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Donors')}>
            <Text style={styles.viewAll}>View All</Text>
          </TouchableOpacity>
        </View>
        
        {recentDonors.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No donors yet</Text>
          </View>
        ) : (
          recentDonors.map((donor, index) => (
            <View key={index} style={styles.donorItem}>
              <View style={styles.donorAvatar}>
                <Text style={styles.avatarText}>{donor.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.donorInfo}>
                <Text style={styles.donorName}>{donor.name}</Text>
                <Text style={styles.donorContact}>{donor.email || donor.phone}</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  subGreeting: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  logoutBtn: {
    padding: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 10,
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statCard1: {
    backgroundColor: '#2196F3',
  },
  statCard2: {
    backgroundColor: '#4CAF50',
  },
  statCard3: {
    backgroundColor: '#FF9800',
  },
  statCard4: {
    backgroundColor: '#9C27B0',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#fff',
    marginTop: 4,
    opacity: 0.9,
  },
  section: {
    backgroundColor: '#fff',
    marginTop: 10,
    padding: 15,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  viewAll: {
    fontSize: 14,
    color: '#2196F3',
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
  },
  actionBtn: {
    alignItems: 'center',
  },
  actionText: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activityContent: {
    flex: 1,
    marginLeft: 12,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  activitySubtitle: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  activityAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  fundItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  fundRank: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#2196F3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankNumber: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  fundInfo: {
    flex: 1,
    marginLeft: 12,
  },
  fundName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#E0E0E0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 3,
  },
  fundAmount: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF9800',
  },
  donorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  donorAvatar: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: '#2196F3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  donorInfo: {
    flex: 1,
    marginLeft: 12,
  },
  donorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  donorContact: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  emptyContainer: {
    padding: 30,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
  },
});