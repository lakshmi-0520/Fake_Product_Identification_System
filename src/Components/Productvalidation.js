import React, { useState, useEffect } from 'react';
import QrScanner from 'react-qr-scanner';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import supabase from '../utils/supabaseClient';
import img from "./th.jpeg";
import './Productvalidation.css';
import CustomNavbar from './CustomNavbar';

const ProductValidation = () => {
  const [scanResult, setScanResult] = useState('');
  const [validationResult, setValidationResult] = useState(null);
  const [producttype, setProductType] = useState('');
  const [brand, setBrand] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProducts = async () => {
      const { data, error } = await supabase
        .from('products')
        .select('id, product, brand');  // Fetch the product name and brand
      if (error) {
        console.error('Error fetching products:', error);
      } else {
        // Remove duplicates and normalize product names
        const uniqueProducts = data.reduce((acc, current) => {
          const normalizedProduct = current.product.toLowerCase();
          const x = acc.find(item => item.product.toLowerCase() === normalizedProduct && item.brand.toLowerCase() === current.brand.toLowerCase());
          if (!x) {
            return acc.concat([current]);
          } else {
            return acc;
          }
        }, []);
        setProducts(uniqueProducts);
      }
    };

    fetchProducts();
  }, []);

  const handleScan = async (data) => {
    if (data) {
      setScanResult(data.text);
      try {
        const API_KEY = process.env.REACT_APP_API_KEY;
        const API_SECRET = process.env.REACT_APP_SECRET_KEY;
        const url = `https://api.pinata.cloud/data/pinList?status=pinned&hashContains=${data.text}`;
        
        const response = await axios.get(url, {
          headers: {
            'pinata_api_key': API_KEY,
            'pinata_secret_api_key': API_SECRET,
          },
        });

        if (response.data && response.data.rows && response.data.rows.length > 0) {
          console.log('Hash found:', response.data.rows[0]);
          setValidationResult(true);
          navigate("/final");

        } else {
          console.log('Hash not found.');
          setValidationResult(false);
          navigate("/wrong");
        }
      } catch (error) {
        console.error('Error fetching from Pinata:', error);
        setValidationResult(false);
      }
    }
  };

  const handleError = (err) => {
    console.error(err);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (producttype && brand) {
      setShowScanner(true);
    }
  };

  const handleProductTypeChange = (e) => {
    const selectedProductType = e.target.value;
    setProductType(selectedProductType);

    // Filter brands based on the selected product type
    const filteredBrands = products.filter(product => product.product.toLowerCase() === selectedProductType.toLowerCase());
    setBrands(filteredBrands);
  };

  return (
    <div className="valid" align="center">
      <br></br>
      <h1>Product Validation</h1><br></br>
      <form onSubmit={handleSubmit}>
        <h3>Product name</h3>
        <select style={{width: '20%'}} value={producttype} onChange={handleProductTypeChange} required>
          <option value="" disabled>Select Type of product</option>
          {[...new Set(products.map(product => product.product.toLowerCase()))].map((product, index) => (
            <option key={index} value={product}>{product}</option>
          ))}
        </select>
        <br /><br></br>
        {producttype && (
          <>
            <h3>Brand</h3>
            <select style={{width: '20%'}} value={brand} onChange={(e) => setBrand(e.target.value)} required>
              <option value="" disabled>Select Brand</option>
              {brands.map((product) => (
                <option key={product.id} value={product.brand.toLowerCase()}>{product.brand}</option>
              ))}
            </select>
            <br /><br></br>
          </>
        )}
        <button type="submit" className="btn btn-primary" style={{width: '10%'}}>Submit</button>
      </form>
      {showScanner && (
        <div>
          <p>Place your QR code in front of camera</p>
          <QrScanner
            onScan={handleScan}
            onError={handleError}
            style={{ height: 400, width: 550 }}
          />
        </div>
      )}
      {validationResult !== null && (
        <p>{validationResult ? <div><h1>found</h1><img alt="img" src={img} height="10%" width="10%"></img></div> : 'Validation Failed: Hash not found.'}</p>
      )}
    </div>
  );  
};

export default ProductValidation;
