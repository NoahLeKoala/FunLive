import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, Tab } from '@/components/ui/tabs';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { GoogleLogin } from 'react-google-login';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import { PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripePromise = loadStripe('your-publishable-key');

const mockHomes = [
  { id: 1, name: 'Cozy Cabin in BC', location: 'British Columbia', price: 120, image: 'https://via.placeholder.com/400x200?text=Cozy+Cabin' },
  { id: 2, name: 'Modern Condo in Toronto', location: 'Ontario', price: 95, image: 'https://via.placeholder.com/400x200?text=Modern+Condo' },
  { id: 3, name: 'Lakeside Retreat', location: 'Quebec', price: 80, image: 'https://via.placeholder.com/400x200?text=Lakeside+Retreat' },
];

function CheckoutForm() {
  const stripe = useStripe();
  const elements = useElements();

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!stripe || !elements) return;
    const result = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: 'https://your-website.com/confirmation',
      },
    });
    if (result.error) {
      console.log(result.error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4">
      <PaymentElement />
      <Button type="submit" disabled={!stripe} className="mt-2">Pay</Button>
    </form>
  );
}

export default function FunLiveApp() {
  const [account, setAccount] = useLocalStorage('funlive_account', null);
  const [homes, setHomes] = useLocalStorage('funlive_homes', mockHomes);
  const [favorites, setFavorites] = useLocalStorage('funlive_favorites', []);
  const [location, setLocation] = useState('');
  const [search, setSearch] = useState('');
  const [newHome, setNewHome] = useState({ name: '', price: '', location: '', image: '' });
  const [currentTab, setCurrentTab] = useState('search');

  const addHome = () => {
    if (newHome.name && newHome.price && newHome.location && newHome.image) {
      const updatedHomes = [...homes, { ...newHome, id: Date.now() }];
      setHomes(updatedHomes);
      setNewHome({ name: '', price: '', location: '', image: '' });
    }
  };

  const toggleFavorite = (homeId) => {
    if (!account) return;
    setFavorites((prev) =>
      prev.includes(homeId) ? prev.filter((id) => id !== homeId) : [...prev, homeId]
    );
  };

  const filteredHomes = homes.filter(
    (home) =>
      home.name.toLowerCase().includes(search.toLowerCase()) ||
      home.location.toLowerCase().includes(search.toLowerCase())
  );

  const login = (username) => {
    setAccount({ username, location });
  };

  const logout = () => {
    setAccount(null);
    setFavorites([]);
  };

  const responseGoogle = (response) => {
    if (response.profileObj) {
      setAccount({ username: response.profileObj.name, location });
    }
  };

  return (
    <div className="p-6 bg-blue-50 min-h-screen text-blue-900">
      <h1 className="text-3xl font-bold mb-4 text-center">FUNLIVE - Rent Happy in Canada 🍁</h1>

      {!account ? (
        <div className="mb-6">
          <Input
            placeholder="Enter your location (Canada only)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="mb-2"
          />
          <Input
            placeholder="Choose a username"
            onKeyDown={(e) => e.key === 'Enter' && login(e.target.value)}
            className="mb-2"
          />
          <GoogleLogin
            clientId="your-google-client-id"
            buttonText="Login with Google"
            onSuccess={responseGoogle}
            onFailure={responseGoogle}
            cookiePolicy={'single_host_origin'}
          />
        </div>
      ) : (
        <div className="mb-6">
          <p>
            Logged in as <strong>{account.username}</strong> from {account.location}{' '}
            <Button onClick={logout} className="ml-2">Logout</Button>
          </p>
        </div>
      )}

      <Tabs value={currentTab} onValueChange={setCurrentTab}>
        <Tab value="search" label="Search Homes">
          <Input
            placeholder="Search homes by name or location"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="mb-4"
          />
          {filteredHomes.map((home) => (
            <Card key={home.id} className="mb-4 bg-white shadow-md">
              <CardContent>
                <img src={home.image} alt={home.name} className="w-full h-48 object-cover mb-2 rounded" />
                <h2 className="text-xl font-semibold">{home.name}</h2>
                <p>{home.location}</p>
                <p>${home.price}/night</p>
                {account && (
                  <Button onClick={() => toggleFavorite(home.id)} className="mt-2">
                    {favorites.includes(home.id) ? 'Remove from Favorites' : 'Add to Favorites'}
                  </Button>
                )}
                <Elements stripe={stripePromise}>
                  <CheckoutForm />
                </Elements>
              </CardContent>
            </Card>
          ))}
        </Tab>

        <Tab value="add" label="Add Home">
          <Input
            placeholder="Home Name"
            value={newHome.name}
            onChange={(e) => setNewHome({ ...newHome, name: e.target.value })}
            className="mb-2"
          />
          <Input
            placeholder="Location"
            value={newHome.location}
            onChange={(e) => setNewHome({ ...newHome, location: e.target.value })}
            className="mb-2"
          />
          <Input
            placeholder="Price per Night"
            type="number"
            value={newHome.price}
            onChange={(e) => setNewHome({ ...newHome, price: e.target.value })}
            className="mb-2"
          />
          <Input
            placeholder="Image URL"
            value={newHome.image}
            onChange={(e) => setNewHome({ ...newHome, image: e.target.value })}
            className="mb-2"
          />
          <Button onClick={addHome}>Add Home</Button>
        </Tab>

        <Tab value="favorites" label="Favorites">
          {favorites.length === 0 ? (
            <p>No favorites yet.</p>
          ) : (
            favorites.map((id) => {
              const home = homes.find((h) => h.id === id);
              return (
                <Card key={home.id} className="mb-2 bg-white shadow-md">
                  <CardContent>
                    <img src={home.image} alt={home.name} className="w-full h-48 object-cover mb-2 rounded" />
                    <h2 className="text-xl font-semibold">{home.name}</h2>
                    <p>{home.location}</p>
                    <p>${home.price}/night</p>
                  </CardContent>
                </Card>
              );
            })
          )}
        </Tab>

        <Tab value="profile" label="Profile">
          <p className="mb-2">Username: {account?.username}</p>
          <p>Location: {account?.location}</p>
        </Tab>
      </Tabs>
    </div>
  );
}
