import React, { useState, useEffect } from "react";
import {
  ScrollView,
  Text,
  TextInput,
  View,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import * as SecureStore from "expo-secure-store";

export default function EditDonorScreen({ route, navigation }) {
  const { donor } = route.params;

  const [form, setForm] = useState({
    title: donor.title,
    firstname: donor.firstname,
    lastname: donor.lastname,
    emailid: donor.emailid,
    phone: donor.phone,
    city: donor.city,
    address: donor.address,
    idtype: donor.idtype,
    idnumber: donor.idnumber,
  });

  const handleChange = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const handleUpdate = async () => {
    try {
      const token = await SecureStore.getItemAsync("userToken");
      const response = await fetch(
        `https://donation-crm.onrender.com/api/fetch/admin/update/${donor._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(form),
        }
      );

      const data = await response.json();
      if (response.ok) {
        Alert.alert("Success", "Donor updated");
        navigation.goBack();
      } else {
        Alert.alert("Error", data.msg || "Update failed");
      }
    } catch (err) {
      console.log(err);
      Alert.alert("Error", "Network error");
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Edit Donor</Text>

      {/* TITLE SELECT */}
      <Text style={styles.label}>Select Title</Text>
      <View style={styles.selectContainer}>
        {['Mr', 'Mrs', 'Miss', 'Dr'].map(item => (
          <TouchableOpacity
            key={item}
            style={[styles.option, form.title === item && styles.selected]}
            onPress={() => handleChange('title', item)}
          >
            <Text style={form.title === item && styles.selectedText}>{item}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* INPUTS */}
      <TextInput placeholder="First Name" style={styles.input} value={form.firstname} onChangeText={t=>handleChange('firstname', t)} />
      <TextInput placeholder="Last Name" style={styles.input} value={form.lastname} onChangeText={t=>handleChange('lastname', t)} />
      <TextInput placeholder="Email" style={styles.input} value={form.emailid} onChangeText={t=>handleChange('emailid', t)} />
      <TextInput placeholder="Phone" style={styles.input} value={form.phone} onChangeText={t=>handleChange('phone', t)} />
      <TextInput placeholder="City" style={styles.input} value={form.city} onChangeText={t=>handleChange('city', t)} />
      <TextInput placeholder="Address" style={styles.input} value={form.address} onChangeText={t=>handleChange('address', t)} />

      {/* ID TYPE */}
      <Text style={styles.label}>Select ID Type</Text>
      <View style={styles.selectContainer}>
        <TouchableOpacity style={[styles.option, form.idtype === 'PAN' && styles.selected]} onPress={()=>handleChange('idtype','PAN')}>
          <Text style={form.idtype === 'PAN' && styles.selectedText}>PAN</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.option, form.idtype === 'AADHAR' && styles.selected]} onPress={()=>handleChange('idtype','AADHAR')}>
          <Text style={form.idtype === 'AADHAR' && styles.selectedText}>Aadhar</Text>
        </TouchableOpacity>
      </View>

      {form.idtype === 'PAN' && (
        <TextInput placeholder="Enter PAN" style={styles.input} value={form.idnumber} onChangeText={t=>handleChange('idnumber', t.toUpperCase())} />
      )}
      {form.idtype === 'AADHAR' && (
        <TextInput placeholder="Enter Aadhar" style={styles.input} keyboardType="numeric" value={form.idnumber} onChangeText={t=>handleChange('idnumber', t)} />
      )}

      <TouchableOpacity style={styles.btn} onPress={handleUpdate}>
        <Text style={styles.btnText}>Update Donor</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:{flex:1, padding:20},
  title:{fontSize:22, textAlign:'center', marginBottom:15, fontWeight:'bold'},
  input:{borderWidth:1, borderColor:'#ccc', padding:10, marginBottom:12, borderRadius:5},
  label:{fontWeight:'bold', marginBottom:6},
  selectContainer:{flexDirection:'row', flexWrap:'wrap', marginBottom:15},
  option:{borderWidth:1, borderColor:'#ccc', padding:10, marginRight:10, marginBottom:10, borderRadius:5},
  selected:{backgroundColor:'#4CAF50', borderColor:'#4CAF50'},
  selectedText:{color:'#fff', fontWeight:'bold'},
  btn:{backgroundColor:'#4CAF50', padding:14, alignItems:'center', borderRadius:6},
  btnText:{color:'#fff', fontWeight:'bold', fontSize:16},
});