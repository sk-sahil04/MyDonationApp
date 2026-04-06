import AsyncStorage from '@react-native-async-storage/async-storage';

export const fetchDonors = async () => {
  try {
    const token = await AsyncStorage.getItem('token'); // login থেকে save করা token
    const response = await fetch('https://donation-crm.onrender.com/api/fetch/admin/all', { // server IP
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`, // JWT token
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Fetch Error:', errorData);
      return [];
    }

    const data = await response.json();
    return data.donors || [];
  } catch (err) {
    console.error('Fetch Exception:', err);
    return [];
  }
};