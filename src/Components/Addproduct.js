import React, { useState, useEffect } from 'react';
import Web3 from 'web3';
import qrcode from 'qrcode';
import axios from 'axios';
import './Addproduct.css';
import FormData from 'form-data';
import CustomNavbar1 from './CustomNavbar1';
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import supabase from '../utils/supabaseClient';  // Import the Supabase client

function Addproduct(props) {
  // State variables
  const [web3, setWeb3] = useState(null);
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState('');
  const [hash, setHash] = useState('');
  const [qrimg, setQrimg] = useState('');
  const [brand, setBrand] = useState('');
  const [productid, setProductid] = useState('');
  const [dom, setDom] = useState('');
  const [price, setPrice] = useState('');
  const [producttype, setProducttype] = useState('');
  const [transactionstats, setTransactionstats] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const initWeb3 = async () => {
      if (await checkMetaMaskInstallation()) {
        try {
          const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
          setAccount(accounts[0]);

          const w3 = new Web3(window.ethereum);
          setWeb3(w3);

          const abi = [
            // ABI goes here
          ];
          const address = '0xf8e81D47203A594245E36C48e151709F0C19fBe8';

          const contractInstance = new w3.eth.Contract(abi, address);
          setContract(contractInstance);
        } catch (error) {
          console.error('Error initializing web3:', error);
          setError('Failed to initialize web3. Please try again.');
        }
      } else {
        setError('');
      }
    };

    initWeb3();
  }, []);

  const checkMetaMaskInstallation = async () => {
    if (typeof window.ethereum !== 'undefined') {
      console.log('MetaMask is installed!');

      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        console.log('MetaMask is connected to account:', accounts[0]);
        return true;
      } catch (error) {
        console.error('User denied account access');
        return false;
      }
    } else {
      console.log('MetaMask is not installed!');
      return false;
    }
  };

  const addproduct = async (e) => {
    e.preventDefault();

    try {
      const response = await qrcode.toDataURL(
        `Brand : ${brand}\nProduct id : ${productid}\nPrice : ${price}\nProduct type : ${producttype}`
      );

      // Set QR code image
      setQrimg(response);

      // Prepare file for IPFS upload
      const base64Data = response.split(',')[1];
      const binaryData = atob(base64Data);
      const arrayBuffer = new ArrayBuffer(binaryData.length);
      const uint8Array = new Uint8Array(arrayBuffer);
      for (let i = 0; i < binaryData.length; i++) {
        uint8Array[i] = binaryData.charCodeAt(i);
      }

      const blob = new Blob([uint8Array], { type: 'image/png' });
      const qrimagefile = new File([blob], `${brand}${productid}`, {
        type: blob.type,
      });

      const formData = new FormData();
      formData.append('file', qrimagefile);

      const API_KEY = process.env.REACT_APP_API_KEY;
      const API_SECRET = process.env.REACT_APP_SECRET_KEY;
      const url = `https://api.pinata.cloud/pinning/pinFileToIPFS`;

      // Upload to IPFS
      const ipfsres = await axios.post(url, formData, {
        maxContentLength: 'Infinity',
        headers: {
          'Content-Type': `multipart/form-data;boundary=${formData._boundary}`,
          pinata_api_key: API_KEY,
          pinata_secret_api_key: API_SECRET,
        },
      });

      // Insert product details into Supabase
      const { data, error } = await supabase
        .from('products')
        .insert([{ product: producttype, brand }]);

      if (error) {
        toast.error('Failed to add product to database. Please try again.', {
          position: "top-right",
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          progress: undefined,
          theme: "colored",
        });
        console.error('Error inserting into Supabase:', error);
        return;
      }

      toast.success("Product added successfully and QR code generated!", {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "colored",
      });

      const response2 = await qrcode.toDataURL(`${ipfsres.data.IpfsHash}`);
      setHash(response2);

      try {
        if (contract && account) {
          const transaction = await contract.methods
            .addproduct(
              ipfsres.data.IpfsHash,
              brand,
              productid,
              dom,
              price,
              producttype
            )
            .send({ from: account });

          console.log(transaction.transactionHash);
          setTransactionstats(transaction.transactionHash);

          toast.success('Transaction successful!', {
            position: "top-right",
            autoClose: 5000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
            progress: undefined,
            theme: "colored",
          });
        }
      } catch (error) {
        toast.error('Failed to send transaction. Please try again.', {
          position: "top-right",
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          progress: undefined,
          theme: "colored",
        });
        console.error('Error sending transaction:', error);
      }
    } catch (error) {
      toast.error('Failed to generate QR code. Please try again.', {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "colored",
      });
      console.error('Error adding product:', error);
    }
  };

  return (
    <div className='singleproduct' align='center' width='100%'>
      <ToastContainer />
      <div className='card' style={{ width: '100%', marginTop: '55px', height: '500px', backgroundColor: '#dcf2f8' }}>
        <br />
        <h2><i>Add Product Details</i></h2><br />
        <form onSubmit={addproduct}>
          <div className='inputbox'>
            <input
              type='text'
              placeholder='Enter Type of Product'
              value={producttype}
              onChange={(e) => setProducttype(e.target.value)}
              style={{ borderRadius: '5px', border: '1px solid grey', height: '35px' }}
              required
              size='60'
            /><br /><br />
          </div>
          <div className='inputbox'>
            <input
              type='text'
              placeholder='Enter Brand'
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              style={{ borderRadius: '5px', border: '1px solid grey', height: '35px' }}
              size='60'
              required
            />
          </div><br />
          <div className='inputbox'>
            <input
              type='text'
              placeholder='Enter Product Id'
              value={productid}
              onChange={(e) => setProductid(e.target.value)}
              style={{ borderRadius: '5px', border: '1px solid grey', height: '35px' }}
              size='60'
              required
            />
          </div><br />
          <div className='inputbox'>
            <input
              type='number'
              placeholder='Enter Price'
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              style={{ borderRadius: '5px', border: '1px solid grey', height: '35px', width: '100%' }}
              required
            />
          </div><br />
          <button className='btn btn-primary' type="submit">
            Add Product
          </button><br />
        </form>
      </div>
      <br />
      {error && <div className='popup'>{error}</div>}
      <div className='qrcode'>
        {hash ? (
          <>
            <img className='hashqrimg' src={hash} alt='QRCode' />
            <a href={hash} download>
              <br /><br />
              <button className='btn btn-primary' style={{ width: '100px'}}>Download</button>
            </a>
          </>
        ) : null}
      </div>
    </div>
  );
}

export default Addproduct;
